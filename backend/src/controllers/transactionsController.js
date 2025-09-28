import Transaction from "../models/Transaction.js";
import Portfolio from "../models/Portfolio.js";
import mongoose from "mongoose";
import { getLatestPrices } from "../services/priceService.js";

// ✅ Create a transaction
export const createTransaction = async (req, res) => {
  try {
    const {
      portfolioId,
      assetType, // "stock", "crypto", "cash"
      symbol,
      cgId,
      action,
      quantity,
      price,
      fee,
      executedAt,
      note,
    } = req.body;

    // ✅ Validate portfolioId
    if (!mongoose.Types.ObjectId.isValid(portfolioId)) {
      return res.status(400).json({ error: "Invalid portfolioId" });
    }

    // ✅ Check portfolio exists
    const portfolio = await Portfolio.findById(portfolioId);
    if (!portfolio) {
      return res.status(404).json({ error: "Portfolio not found" });
    }

    // ✅ For non-cash transactions, validate required fields
    if (assetType !== "cash" && (!symbol || !quantity || !price)) {
      return res.status(400).json({ error: "Missing required fields for non-cash transaction" });
    }

    // ✅ For cash, treat "quantity" as total amount
    const tx = new Transaction({
      portfolioId: new mongoose.Types.ObjectId(portfolioId),
      assetType, // "cash", "stock", or "crypto"
      symbol: assetType === "cash" ? "CASH" : symbol,
      cgId,
      action,
      quantity: assetType === "cash" ? quantity : quantity,
      price: assetType === "cash" ? 1 : price, // cash always price=1 to simplify
      fee,
      executedAt: executedAt || new Date(),
      note,
    });

    await tx.save();

    // ✅ Skip price fetching for cash
    if (assetType !== "cash") {
      try {
        await getLatestPrices([symbol], assetType);
      } catch (priceErr) {
        console.error("Price fetch failed:", priceErr.message);
      }
    }

    res.status(201).json(tx);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ Get all transactions
export const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find().sort({ createdAt: -1 });
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ Get holdings with Daily Gain/Loss
// export const getHoldingsWithGainLoss = async (req, res) => {
//   try {
//     const { portfolioId } = req.params;

//     // Fetch all transactions for this portfolio
//     const transactions = await Transaction.find({ portfolioId });

//     // Fetch current prices for non-cash assets
//     const symbols = transactions.filter(t => t.assetType !== "cash").map(t => t.symbol);
//     const currentPrices = symbols.length > 0 ? await getLatestPrices(symbols, "stock") : {};

//     // Group holdings by symbol
//     const holdingsMap = {};

//     transactions.forEach(tx => {
//       const key = tx.assetType === "cash" ? "CASH" : tx.symbol;

//       if (!holdingsMap[key]) {
//         holdingsMap[key] = {
//           symbol: key,
//           type: tx.assetType,
//           shares: 0,
//           avgCost: 0,
//           totalCost: 0,
//           marketValue: 0,
//           gainLoss: 0,
//           gainLossPercent: 0,
//           dayChange: 0,
//           dayChangePercent: 0
//         };
//       }

//       // Update holdings
//       const holding = holdingsMap[key];
//       holding.shares += tx.quantity;
//       holding.totalCost += tx.quantity * tx.price;
//       holding.avgCost = holding.totalCost / holding.shares;

//       if (tx.assetType === "cash") {
//         holding.marketValue = holding.shares; // cash value = total amount
//       } else {
//         const currentPrice = currentPrices[tx.symbol]?.price || tx.price;
//         const prevPrice = currentPrices[tx.symbol]?.prevPrice || tx.price;

//         holding.marketValue = holding.shares * currentPrice;
//         holding.gainLoss = holding.marketValue - holding.totalCost;
//         holding.gainLossPercent = (holding.gainLoss / holding.totalCost) * 100;

//         // Daily change
//         holding.dayChange = (currentPrice - prevPrice) * holding.shares;
//         holding.dayChangePercent = ((currentPrice - prevPrice) / prevPrice) * 100;
//       }
//     });

//     // Convert to array for frontend
//     const holdings = Object.values(holdingsMap);

//     res.json(holdings);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// };

export const getHoldingsWithGainLoss = async (req, res) => {
  try {
    const { portfolioId } = req.params;

    // Fetch all transactions for this portfolio
    const transactions = await Transaction.find({ portfolioId });

    // Fetch prices for non-cash assets
    const symbols = transactions.filter(t => t.assetType !== "cash").map(t => t.symbol);
    const currentPrices = symbols.length > 0 ? await getLatestPrices(symbols, "stock") : {};

    // Group holdings
    const holdingsMap = {};

    transactions.forEach(tx => {
      const key = tx.assetType === "cash" ? "CASH" : tx.symbol;

      if (!holdingsMap[key]) {
        holdingsMap[key] = {
          id: tx._id,
          symbol: key,
          name: tx.assetType === "cash" ? "Cash" : key,
          type: tx.assetType,
          shares: 0,
          avgCost: 0,
          marketValue: 0,
          gainLoss: 0,
          gainLossPercent: 0,
          dayChange: 0,
          dayChangePercent: 0,
          currentPrice: tx.assetType === "cash" ? 1 : 0, // set initial
        };
      }

      const holding = holdingsMap[key];
      holding.shares += tx.quantity;
      holding.avgCost = (holding.avgCost * (holding.shares - tx.quantity) + tx.price * tx.quantity) / holding.shares;

      if (tx.assetType === "cash") {
        // Cash doesn't have price fluctuations
        holding.currentPrice = 1;
        holding.marketValue = holding.shares;
        holding.gainLoss = 0;
        holding.gainLossPercent = 0;
        holding.dayChange = 0;
        holding.dayChangePercent = 0;
      } else {
        const currentPrice = currentPrices[tx.symbol]?.price || tx.price;
        const prevPrice = currentPrices[tx.symbol]?.prevPrice || tx.price;

        holding.currentPrice = currentPrice;
        holding.marketValue = holding.shares * currentPrice;
        holding.gainLoss = holding.marketValue - (holding.shares * holding.avgCost);
        holding.gainLossPercent = (holding.gainLoss / (holding.shares * holding.avgCost)) * 100;
        holding.dayChange = (currentPrice - prevPrice) * holding.shares;
        holding.dayChangePercent = ((currentPrice - prevPrice) / prevPrice) * 100;
      }
    });

    res.json(Object.values(holdingsMap));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};



// ✅ Update transaction
export const updateTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid transaction id" });
    }

    // Find and update
    const updatedTx = await Transaction.findByIdAndUpdate(
      id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!updatedTx) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    res.json(updatedTx);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ Delete transaction
export const deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid transaction id" });
    }

    const deletedTx = await Transaction.findByIdAndDelete(id);

    if (!deletedTx) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    res.json({ message: "Transaction deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
