import axios from "axios";
import dotenv from "dotenv";
import ValidSymbol from "../models/ValidSymbol.js";
dotenv.config();

const TWELVE_DATA_API_KEY = process.env.TWELVE_DATA_API_KEY;
const TWELVE_DATA_BASE_URL = "https://api.twelvedata.com";
const COINGECKO_BASE_URL = "https://api.coingecko.com/api/v3";

// cache full coin list (refresh once per day)
let coinList = [];
let lastCoinListFetch = 0;

async function loadCoinList() {
  const now = Date.now();
  if (coinList.length && now - lastCoinListFetch < 24 * 60 * 60 * 1000) {
    return coinList; // reuse cache
  }
  try {
    const { data } = await axios.get(`${COINGECKO_BASE_URL}/coins/list`);
    coinList = data; // [{ id, symbol, name }]
    lastCoinListFetch = now;
  } catch (err) {
    console.error("❌ Failed to fetch CoinGecko coin list:", err.message);
  }
  return coinList;
}

// Import crypto mapping from constants
import { cryptoSymbolToId } from "../constants/cryptoMappings.js";

// --- MAIN VALIDATION ---
export const validateSymbol = async (symbol, assetType = "auto") => {
  try {
    const symbolUpper = symbol.toUpperCase();

    // --- Check cache first ---
    const cachedSymbol = await ValidSymbol.findOne({
      symbol: symbolUpper,
      lastValidated: { $gt: new Date(Date.now() - 24 * 60 * 60 * 1000) }, // Cache for 24h
    });
    if (cachedSymbol) {
      // If assetType is specified and doesn't match cached type, invalidate cache
      if (assetType !== "auto" && cachedSymbol.type !== assetType) {
        await ValidSymbol.deleteOne({ symbol: symbolUpper });
      } else {
        return { valid: true, symbol: cachedSymbol };
      }
    }

    // --- Validate based on assetType ---
    if (assetType === "crypto") {
      console.log(
        `🔍 [VALIDATION] Validating ${symbolUpper} as CRYPTO against CoinGecko`
      );

      // First, check if symbol is in manual crypto mapping
      if (cryptoSymbolToId[symbolUpper]) {
        console.log(
          `✅ [VALIDATION] ${symbolUpper} found in manual crypto mapping`
        );
        const coins = await loadCoinList();
        const match = coins.find((c) => c.id === cryptoSymbolToId[symbolUpper]);

        if (match) {
          console.log(
            `✅ [VALIDATION] ${symbolUpper} validated: ${match.name} (ID: ${match.id})`
          );
          const validSymbol = await ValidSymbol.findOneAndUpdate(
            { symbol: symbolUpper },
            {
              $set: {
                name: match.name,
                type: "crypto",
                lastValidated: new Date(),
              },
            },
            { upsert: true, new: true }
          );
          return { valid: true, symbol: validSymbol };
        }
      }

      // Fallback to dynamic lookup if not in manual mapping
      const coins = await loadCoinList();
      const match = coins.find(
        (c) => c.symbol.toLowerCase() === symbol.toLowerCase()
      );

      if (match) {
        console.log(
          `✅ [VALIDATION] ${symbolUpper} found via dynamic lookup: ${match.name} (ID: ${match.id})`
        );
        const validSymbol = await ValidSymbol.findOneAndUpdate(
          { symbol: symbolUpper },
          {
            $set: {
              name: match.name,
              type: "crypto",
              lastValidated: new Date(),
            },
          },
          { upsert: true, new: true }
        );
        return { valid: true, symbol: validSymbol };
      } else {
        console.log(`❌ [VALIDATION] ${symbolUpper} NOT found in CoinGecko`);
        return { valid: false, error: "Crypto symbol not found in CoinGecko" };
      }
    } else if (assetType === "stock") {
      console.log(
        `🔍 [VALIDATION] Validating ${symbolUpper} as STOCK against Twelve Data`
      );
      // Only validate against Twelve Data for stocks
      try {
        const response = await axios.get(`${TWELVE_DATA_BASE_URL}/quote`, {
          params: { symbol: symbolUpper, apikey: TWELVE_DATA_API_KEY },
          timeout: 10000,
        });
        const quoteData = response.data;

        if (quoteData && quoteData.symbol) {
          console.log(
            `✅ [VALIDATION] ${symbolUpper} found in Twelve Data: ${
              quoteData.name || quoteData.symbol
            }`
          );
          const validSymbol = await ValidSymbol.findOneAndUpdate(
            { symbol: quoteData.symbol.toUpperCase() },
            {
              $set: {
                name: quoteData.name || quoteData.symbol,
                type: "stock",
                lastValidated: new Date(),
              },
            },
            { upsert: true, new: true }
          );
          return { valid: true, symbol: validSymbol };
        } else {
          console.log(
            `❌ [VALIDATION] ${symbolUpper} NOT found in Twelve Data`
          );
          return {
            valid: false,
            error: "Stock symbol not found in Twelve Data",
          };
        }
      } catch (err) {
        console.log(
          `❌ [VALIDATION] Error validating ${symbolUpper} as stock:`,
          err.message
        );
        return { valid: false, error: "Stock symbol not found in Twelve Data" };
      }
    } else {
      // assetType is "auto" - prioritize crypto mapping first
      // --- 1) Check if symbol is in manual crypto mapping ---
      if (cryptoSymbolToId[symbolUpper]) {
        console.log(
          `✅ [VALIDATION] ${symbolUpper} found in manual crypto mapping (auto mode)`
        );
        const coins = await loadCoinList();
        const match = coins.find((c) => c.id === cryptoSymbolToId[symbolUpper]);

        if (match) {
          console.log(
            `✅ [VALIDATION] ${symbolUpper} validated: ${match.name} (ID: ${match.id})`
          );
          const validSymbol = await ValidSymbol.findOneAndUpdate(
            { symbol: symbolUpper },
            {
              $set: {
                name: match.name,
                type: "crypto",
                lastValidated: new Date(),
              },
            },
            { upsert: true, new: true }
          );
          return { valid: true, symbol: validSymbol };
        }
      }

      // --- 2) Try Twelve Data (stocks/forex) ---
      try {
        const response = await axios.get(`${TWELVE_DATA_BASE_URL}/quote`, {
          params: { symbol: symbolUpper, apikey: TWELVE_DATA_API_KEY },
          timeout: 10000,
        });
        const quoteData = response.data;

        if (quoteData && quoteData.symbol) {
          const validSymbol = await ValidSymbol.findOneAndUpdate(
            { symbol: quoteData.symbol.toUpperCase() },
            {
              $set: {
                name: quoteData.name || quoteData.symbol,
                type: "stock",
                lastValidated: new Date(),
              },
            },
            { upsert: true, new: true }
          );
          return { valid: true, symbol: validSymbol };
        }
      } catch (err) {
        // ignore here, we'll try crypto fallback
      }

      // --- 3) Try CoinGecko (crypto) as final fallback ---
      const coins = await loadCoinList();
      const match = coins.find(
        (c) => c.symbol.toLowerCase() === symbol.toLowerCase()
      );

      if (match) {
        const validSymbol = await ValidSymbol.findOneAndUpdate(
          { symbol: symbolUpper },
          {
            $set: {
              name: match.name,
              type: "crypto",
              lastValidated: new Date(),
            },
          },
          { upsert: true, new: true }
        );
        return { valid: true, symbol: validSymbol };
      }

      // --- If not found in either ---
      return { valid: false, error: "Symbol not found or invalid" };
    }
  } catch (error) {
    if (error.response?.status === 429) {
      return { valid: false, error: "Rate limit exceeded. Try later." };
    }
    if (error.code === "ECONNABORTED") {
      return { valid: false, error: "Request timeout. Try again." };
    }
    console.error("Error validating symbol:", error.message);
    return { valid: false, error: "Unable to validate symbol" };
  }
};

// --- Get cached valid symbols (autocomplete) ---
export const getCachedValidSymbols = async (searchTerm = "") => {
  try {
    const regex = new RegExp(searchTerm, "i");
    return await ValidSymbol.find({
      $or: [{ symbol: regex }, { name: regex }],
      lastValidated: { $gt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    }).limit(10);
  } catch (error) {
    console.error("Error fetching cached symbols:", error.message);
    return [];
  }
};
