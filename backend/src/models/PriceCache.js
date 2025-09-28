import mongoose from "mongoose";

const priceCacheSchema = new mongoose.Schema(
  {
    symbol: String, // e.g. BTC/USD, AAPL
    assetType: {
      type: String,
      enum: ["crypto", "stock", "forex"],
      required: true,
    }, // NEW: asset type for compound key
    source: { type: String, enum: ["coingecko", "twelvedata"] },
    price: Number,
    previousClose: Number,
    change24h: Number,
    currency: String,
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Compound index for symbol + assetType to ensure uniqueness
priceCacheSchema.index({ symbol: 1, assetType: 1 }, { unique: true });

export default mongoose.model("PriceCache", priceCacheSchema);
