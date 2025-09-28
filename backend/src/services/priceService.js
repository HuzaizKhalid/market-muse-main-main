// services/priceService.js
import axios from "axios";
import dotenv from "dotenv";
import PriceCache from "../models/PriceCache.js";
dotenv.config();

const TWELVE_DATA_API_KEY = process.env.TWELVE_DATA_API_KEY;
const COINGECKO_BASE_URL = "https://api.coingecko.com/api/v3";
const TWELVE_DATA_BASE_URL = "https://api.twelvedata.com";

// Import crypto mapping from constants
import { cryptoSymbolToId } from "../constants/cryptoMappings.js";

// --- Cache for dynamic symbol lookup ---
let coinList = [];

/**
 * Load full coin list from CoinGecko (run once at app start).
 */
export async function loadCoinList() {
  try {
    const { data } = await axios.get(`${COINGECKO_BASE_URL}/coins/list`);
    coinList = data; // [{ id, symbol, name }]
  } catch (err) {
    console.error("❌ Failed to load CoinGecko coin list:", err.message);
  }
}

/**
 * Resolve crypto ID dynamically if not in manual map.
 */
function resolveCryptoId(symbol) {
  if (!symbol) return null;

  const manualId = cryptoSymbolToId[symbol.toUpperCase()];
  if (manualId) return manualId;

  const sym = symbol.toLowerCase();
  const match = coinList.find((c) => c.symbol.toLowerCase() === sym);
  return match ? match.id : null;
}

// --- helpers ---
function normalizeSymbol(sym) {
  if (!sym) return sym;
  let s = sym.trim().toUpperCase();
  if (s === "APPL") return "AAPL"; // common typo
  return s.replace(/^GPB\//, "GBP/");
}

function inferType(sym) {
  const s = normalizeSymbol(sym);
  if (s.includes("/")) return "forex"; // FX + metals
  return "stock";
}

// --- CRYPTO ---
export async function getCryptoPrices(symbols) {
  if (!symbols.length) return {};

  const ids = symbols
    .map((sym) => {
      const id = cryptoSymbolToId[sym.toUpperCase()] || resolveCryptoId(sym);
      return id;
    })
    .filter(Boolean);

  if (!ids.length) {
    return {};
  }

  try {
    const { data } = await axios.get(`${COINGECKO_BASE_URL}/simple/price`, {
      params: {
        ids: ids.join(","),
        vs_currencies: "usd",
        include_24hr_change: "true",
      },
    });

    const result = {};
    for (const sym of symbols) {
      const id =
        cryptoSymbolToId[sym.toUpperCase()] ||
        resolveCryptoId(sym.toUpperCase());

      if (id && data[id]) {
        const price = parseFloat(data[id].usd);
        const change24h = parseFloat(data[id].usd_24h_change);

        result[sym] = {
          symbol: sym,
          type: "crypto",
          price: price,
          previousClose: parseFloat(price / (1 + change24h / 100)),
          change24h: change24h,
          currency: "USD",
        };
      }
    }

    return result;
  } catch (err) {
    console.error("❌ Error fetching crypto prices:", err.message);
    console.error("❌ Error details:", err.response?.data || err);
    return {};
  }
}

// --- STOCKS/FOREX ---
export async function getStockPrices(symbols) {
  if (!symbols.length) return {};

  if (!TWELVE_DATA_API_KEY) {
    console.error("❌ Missing Twelve Data API key!");
    return {};
  }
  try {
    const normSymbols = symbols.map(normalizeSymbol);
    const joined = normSymbols.join(",");
    const url = `${TWELVE_DATA_BASE_URL}/quote?symbol=${joined}&apikey=${TWELVE_DATA_API_KEY}`;
    const { data } = await axios.get(url);

    const result = {};
    if (normSymbols.length === 1) {
      const stockData = data;
      const sym = normSymbols[0];
      if (stockData && stockData.close) {
        result[sym] = {
          symbol: sym,
          type: inferType(sym),
          price: parseFloat(stockData.close),
          previousClose: parseFloat(stockData.previous_close) || null,
          change24h: stockData.percent_change
            ? parseFloat(stockData.percent_change)
            : null,
          currency: stockData.currency || "USD",
        };
      }
    } else {
      for (const sym of normSymbols) {
        const stockData = data[sym] || {};
        if (stockData && stockData.close) {
          result[sym] = {
            symbol: sym,
            type: inferType(sym),
            price: parseFloat(stockData.close),
            previousClose: parseFloat(stockData.previous_close) || null,
            change24h: stockData.percent_change
              ? parseFloat(stockData.percent_change)
              : null,
            currency: stockData.currency || "USD",
          };
        }
      }
    }
    return result;
  } catch (err) {
    console.error("❌ Error fetching stock/forex prices:", err.message);
    return {};
  }
}

export async function getLatestPrices(symbols, type = "auto") {
  if (!symbols || !symbols.length) return {};

  const results = {};

  // Process each symbol individually with its expected type
  for (const sym of symbols) {
    // Determine expected asset type for this symbol
    const isCryptoMapped =
      cryptoSymbolToId[sym.toUpperCase()] || resolveCryptoId(sym.toUpperCase());
    const expectedType =
      type === "auto" ? (isCryptoMapped ? "crypto" : inferType(sym)) : type;

    const cachedPrice = await PriceCache.findOne({
      symbol: sym,
      assetType: expectedType,
    });

    if (cachedPrice && cachedPrice.price) {
      // Use cached data if available and recent (within 5 minutes)
      const cacheAge = Date.now() - cachedPrice.lastUpdated.getTime();
      if (cacheAge < 5 * 60 * 1000) {
        // 5 minutes
        results[sym] = {
          symbol: sym,
          price: cachedPrice.price,
          previousClose: cachedPrice.previousClose || null,
          change24h: cachedPrice.change24h || null,
          currency: cachedPrice.currency || "USD",
          type: cachedPrice.assetType,
        };
        continue; // Skip to next symbol
      }
    }

    // Fetch fresh data for this symbol
    let freshData = {};
    if (expectedType === "crypto") {
      freshData = await getCryptoPrices([sym]);
    } else if (expectedType === "stock" || expectedType === "forex") {
      freshData = await getStockPrices([sym]);
    }

    if (freshData[sym] && freshData[sym].price) {
      const priceData = freshData[sym];

      // Cache the new price with compound key
      await PriceCache.updateOne(
        { symbol: sym, assetType: expectedType },
        {
          $set: {
            price: priceData.price,
            previousClose: priceData.previousClose || null,
            change24h: priceData.change24h || null,
            currency: priceData.currency || "USD",
            source: expectedType === "crypto" ? "coingecko" : "twelvedata",
            lastUpdated: new Date(),
          },
        },
        { upsert: true }
      );

      results[sym] = priceData;
    } else if (cachedPrice && cachedPrice.price) {
      // If fresh data not available, fallback to cached price even if stale
      results[sym] = {
        symbol: sym,
        price: cachedPrice.price,
        previousClose: cachedPrice.previousClose || null,
        change24h: cachedPrice.change24h || null,
        currency: cachedPrice.currency || "USD",
        type: cachedPrice.assetType,
      };
    }
  }

  return results;
}
