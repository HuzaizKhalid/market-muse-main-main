import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    portfolioId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "Portfolio", 
      required: true 
    },
    assetType: {
      type: String,
      enum: ["stock", "crypto", "cash"], // ✅ Added "cash"
      required: true
    },
    symbol: { 
      type: String, 
      required: true 
    },
    cgId: String,
    action: {
      type: String,
      enum: ["BUY", "SELL"],
      required: true
    },
    quantity: { 
      type: Number, 
      required: true 
    },
    price: { 
      type: Number, 
      required: true 
    },
    fee: { 
      type: Number, 
      default: 0 
    },
    executedAt: { 
      type: Date, 
      default: Date.now 
    },
    note: String
  },
  { timestamps: true }
);

export default mongoose.model("Transaction", transactionSchema);
