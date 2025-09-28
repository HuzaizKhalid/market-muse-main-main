// jobs/poller.js
import Transaction from "../models/Transaction.js";
import Asset from "../models/Asset.js";
import PriceCache from "../models/PriceCache.js";
import logger from "../utils/logger.js";
import { emitPricesUpdate } from "../sockets/index.js";
import {
  getLatestPrices,
  getCryptoPrices,
  getStockPrices,
} from "../services/priceService.js";
import { cryptoSymbolToId } from "../constants/cryptoMappings.js";

const RATE_LIMIT_PER_MIN = Number(process.env.TWELVEDATA_LIMIT_PER_MIN || 8);
const CACHE_EXPIRY_MS = 5 * 60 * 1000; // Cache expiry time
const SYMBOLS_REFRESH_MS = 5 * 60 * 1000;

const marketCache = new Map();
let cryptoRing = [];
let stockRing = [];
let cryptoPtr = 0;
let stockPtr = 0;
let isCryptoPolling = false;
let isStockPolling = false;

function normalize(sym) {
  return sym ? String(sym).trim().toUpperCase() : null;
}

// Helper to create compound key for marketCache
function makeCacheKey(symbol, assetType) {
  return `${symbol}::${assetType}`;
}

function classifySymbol(sym) {
  const s = normalize(sym);
  if (!s) return null;

  // Check if the symbol is a known crypto symbol
  if (cryptoSymbolToId[s]) {
    return { type: "crypto", symbol: s };
  }

  // Otherwise, classify as stock
  return { type: "stock", symbol: s };
}

async function loadSymbolsFromDB() {
  // Get symbols with their asset types from transactions
  const transactions = await Transaction.find({}, "symbol assetType").lean();
  const symbolMap = new Map();

  // Group by symbol and collect asset types (prefer explicit types over auto)
  transactions.forEach((tx) => {
    const sym = normalize(tx.symbol);
    if (!sym) return;

    if (!symbolMap.has(sym)) {
      symbolMap.set(sym, { types: new Set(), count: 0 });
    }

    const entry = symbolMap.get(sym);
    entry.types.add(tx.assetType);
    entry.count++;
  });

  // Log asset types per symbol for debugging
  for (const [symbol, data] of symbolMap) {
    logger.info(
      `Symbol: ${symbol}, Asset Types: ${Array.from(data.types).join(", ")}`
    );
  }

  // Classify symbols based on their transaction asset types
  // Now we need to handle compound keys: symbol + assetType
  cryptoRing = [];
  stockRing = [];

  for (const [symbol, data] of symbolMap) {
    // Create separate entries for each asset type
    for (const assetType of data.types) {
      if (assetType === "crypto") {
        cryptoRing.push({ symbol, assetType });
      } else if (assetType === "stock" || assetType === "forex") {
        stockRing.push({ symbol, assetType });
      } else if (assetType === "auto") {
        // For auto, determine the type
        const classified = classifySymbol(symbol);
        if (classified?.type === "crypto") {
          cryptoRing.push({ symbol, assetType: "crypto" });
        } else {
          stockRing.push({ symbol, assetType: "stock" });
        }
      }
    }
  }

  if (cryptoPtr >= cryptoRing.length) cryptoPtr = 0;
  if (stockPtr >= stockRing.length) stockPtr = 0;

  logger.info(
    `📈 Symbols loaded → crypto: ${cryptoRing.length}, stocks: ${stockRing.length}`
  );
}

function nextBatch(ring, ptr, n) {
  if (!ring.length) return { batch: [], newPtr: ptr };
  const out = [];
  let p = ptr;
  for (let i = 0; i < Math.min(n, ring.length); i++) {
    out.push(ring[p]);
    p = (p + 1) % ring.length;
  }
  return { batch: out, newPtr: p };
}

async function doPoll(batch, type) {
  const updates = {};
  try {
    // Extract symbols from batch objects
    const symbols = batch.map((item) =>
      typeof item === "string" ? item : item.symbol
    );

    // Bypass cache and fetch fresh data directly
    let results = {};
    if (type === "crypto") {
      results = await getCryptoPrices(symbols);
    } else if (type === "stock" || type === "forex") {
      results = await getStockPrices(symbols);
    } else {
      const stockSymbols = symbols.filter(
        (sym) => !cryptoSymbolToId[sym.toUpperCase()]
      );
      const cryptoSymbols = symbols.filter(
        (sym) => cryptoSymbolToId[sym.toUpperCase()]
      );
      const [stocks, cryptos] = await Promise.all([
        stockSymbols.length ? getStockPrices(stockSymbols) : {},
        cryptoSymbols.length ? getCryptoPrices(cryptoSymbols) : {},
      ]);
      results = { ...stocks, ...cryptos };
    }

    for (const item of batch) {
      const sym = typeof item === "string" ? item : item.symbol;
      const assetType = typeof item === "string" ? type : item.assetType;

      const data = results?.[sym];
      if (!data) {
        logger.warn(`❌ No data for symbol: ${sym}`);
        continue;
      }

      const price = Number(data.price);
      if (!Number.isFinite(price)) {
        logger.warn(
          `❌ Invalid price for symbol: ${sym}, price: ${data.price}`
        );
        continue;
      }

      const entry = {
        price,
        ts: Date.now(),
        previousClose: data.previousClose || null,
        change24h: data.change24h || null,
        currency: data.currency || "USD",
      };
      const cacheKey = makeCacheKey(sym, assetType);
      marketCache.set(cacheKey, entry);
      updates[cacheKey] = entry;
      logger.info(
        `✅ Updated ${sym} (${assetType}): price=${price}, prevClose=${data.previousClose}, change24h=${data.change24h}`
      );

      await Asset.updateMany(
        { symbol: sym },
        { $set: { latestPrice: price, lastUpdated: new Date() } }
      );

      // Update PriceCache with compound key (symbol + assetType)
      await PriceCache.updateOne(
        { symbol: sym, assetType: assetType },
        {
          $set: {
            price: price,
            previousClose: data.previousClose || null,
            change24h: data.change24h || null,
            currency: data.currency || "USD",
            source: assetType === "crypto" ? "coingecko" : "twelvedata",
            lastUpdated: new Date(),
          },
        },
        { upsert: true }
      );
    }
    if (Object.keys(updates).length > 0) {
      emitPricesUpdate(updates);
      logger.info(`📣 Emitted ${Object.keys(updates).length} ${type} updates`);
    }
  } catch (err) {
    logger.error(`❌ Polling error: ${err.message}`);
  }
}

async function pollCrypto() {
  if (isCryptoPolling) return;
  isCryptoPolling = true;
  const { batch, newPtr } = nextBatch(cryptoRing, cryptoPtr, 10);
  cryptoPtr = newPtr;
  if (batch.length) {
    const symbols = batch.map((item) =>
      typeof item === "string" ? item : `${item.symbol}(${item.assetType})`
    );
    logger.info(`🪙 Polling crypto: ${symbols.join(", ")}`);
    await doPoll(batch, "crypto");
  }
  isCryptoPolling = false;
}

async function pollStocks() {
  if (isStockPolling) return;
  isStockPolling = true;
  const { batch, newPtr } = nextBatch(stockRing, stockPtr, RATE_LIMIT_PER_MIN);
  stockPtr = newPtr;
  if (batch.length) {
    const symbols = batch.map((item) =>
      typeof item === "string" ? item : `${item.symbol}(${item.assetType})`
    );
    logger.info(`📊 Polling stocks: ${symbols.join(", ")}`);
    await doPoll(batch, "stock");
  }
  isStockPolling = false;
}

export function getCachedQuote(symbol, assetType) {
  const key = makeCacheKey(normalize(symbol), assetType);
  return marketCache.get(key);
}

export function getAllCachedQuotes() {
  return Object.fromEntries(marketCache.entries());
}

export async function startPoller() {
  await loadSymbolsFromDB();
  setInterval(loadSymbolsFromDB, SYMBOLS_REFRESH_MS);
  setInterval(pollCrypto, 2 * 60 * 1000); // crypto every 2m
  setInterval(pollStocks, 5 * 60 * 1000); // stocks every 5m

  logger.info("🚀 Poller started");
}
