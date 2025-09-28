import Transaction from "../models/Transaction.js";
import Portfolio from "../models/Portfolio.js";
import mongoose from "mongoose";
import { getLatestPrices } from "../services/priceService.js";

// Get historical holdings for a specific date range
export const getHistoricalHoldings = async (req, res) => {
  try {
    const { portfolioId } = req.params;
    const { startDate, endDate, type } = req.query;

    // Validate portfolioId
    if (!mongoose.Types.ObjectId.isValid(portfolioId)) {
      return res.status(400).json({ error: "Invalid portfolioId" });
    }

    // Check portfolio exists
    const portfolio = await Portfolio.findById(portfolioId);
    if (!portfolio) {
      return res.status(404).json({ error: "Portfolio not found" });
    }

    // Calculate date range based on type if not provided
    let queryStartDate, queryEndDate;
    if (startDate && endDate) {
      queryStartDate = new Date(startDate);
      queryEndDate = new Date(endDate);
    } else if (type) {
      const currentDate = new Date();
      if (type === 'biweekly') {
        queryStartDate = new Date(currentDate.getTime() - 14 * 24 * 60 * 60 * 1000);
        queryEndDate = currentDate;
      } else if (type === 'monthly') {
        queryStartDate = new Date(currentDate.getTime() - 30 * 24 * 60 * 60 * 1000);
        queryEndDate = currentDate;
      } else {
        return res.status(400).json({ error: "Invalid type. Use 'biweekly' or 'monthly'" });
      }
    } else {
      return res.status(400).json({ error: "Either provide startDate/endDate or type parameter" });
    }

    // Fetch transactions up to the end date for the portfolio
    const transactions = await Transaction.find({
      portfolioId: new mongoose.Types.ObjectId(portfolioId),
      $or: [
        { executedAt: { $lte: queryEndDate } },
        { createdAt: { $lte: queryEndDate } }
      ]
    }).sort({ 
      createdAt: 1
    });

    if (!transactions.length) {
      return res.json({
        portfolio,
        holdings: [],
        period: {
          startDate: queryStartDate.toISOString(),
          endDate: queryEndDate.toISOString(),
          type: type || 'custom'
        },
        summary: {
          totalValue: 0,
          totalCost: 0,
          totalPnL: 0,
          totalPnLPct: 0,
          totalHoldings: 0
        }
      });
    }

    // Get unique symbols for price fetching
    const symbols = [...new Set(transactions.filter(t => t.assetType !== 'cash').map(t => t.symbol))];
    
    // Fetch current prices (in a real system, you'd fetch historical prices for the end date)
    const currentPrices = symbols.length > 0 ? await getLatestPrices(symbols, 'stock') : {};

    // Calculate holdings as of the end date
    const holdingsMap = {};

    transactions.forEach(tx => {
      const key = tx.assetType === 'cash' ? 'CASH' : tx.symbol;

      if (!holdingsMap[key]) {
        holdingsMap[key] = {
          symbol: key,
          name: tx.assetType === 'cash' ? 'Cash' : key,
          type: tx.assetType,
          quantity: 0,
          totalCost: 0,
          transactions: []
        };
      }

      holdingsMap[key].transactions.push(tx);

      if (tx.action === 'BUY') {
        holdingsMap[key].quantity += tx.quantity;
        holdingsMap[key].totalCost += tx.quantity * tx.price;
      } else if (tx.action === 'SELL') {
        holdingsMap[key].quantity -= tx.quantity;
        // For sells, reduce cost basis proportionally
        const costPerUnit = holdingsMap[key].quantity > 0 ? holdingsMap[key].totalCost / holdingsMap[key].quantity : 0;
        holdingsMap[key].totalCost -= tx.quantity * costPerUnit;
      }
    });

    // Calculate current values and P&L
    const holdings = Object.values(holdingsMap)
      .filter(holding => holding.quantity > 0)
      .map(holding => {
        const avgCost = holding.quantity > 0 ? holding.totalCost / holding.quantity : 0;
        
        if (holding.type === 'cash') {
          return {
            ...holding,
            avgCost: 1,
            currentPrice: 1,
            currentValue: holding.quantity,
            totalPnL: 0,
            totalPnLPct: 0,
            todaysChange: 0,
            updatedAt: new Date().toISOString()
          };
        }

        const priceData = currentPrices[holding.symbol] || {};
        const currentPrice = priceData.price || avgCost;
        const currentValue = holding.quantity * currentPrice;
        const totalPnL = currentValue - holding.totalCost;
        const totalPnLPct = holding.totalCost > 0 ? (totalPnL / holding.totalCost) * 100 : 0;
        const todaysChange = priceData.change24h ? (priceData.change24h / 100) * currentValue : 0;

        return {
          ...holding,
          avgCost: Number(avgCost.toFixed(4)),
          currentPrice: Number(currentPrice.toFixed(4)),
          currentValue: Number(currentValue.toFixed(2)),
          totalPnL: Number(totalPnL.toFixed(2)),
          totalPnLPct: Number(totalPnLPct.toFixed(2)),
          todaysChange: Number(todaysChange.toFixed(2)),
          updatedAt: new Date().toISOString()
        };
      });

    // Calculate portfolio summary
    const summary = {
      totalValue: holdings.reduce((sum, h) => sum + h.currentValue, 0),
      totalCost: holdings.reduce((sum, h) => sum + h.totalCost, 0),
      totalPnL: holdings.reduce((sum, h) => sum + h.totalPnL, 0),
      totalPnLPct: 0,
      totalHoldings: holdings.length
    };
    summary.totalPnLPct = summary.totalCost > 0 ? (summary.totalPnL / summary.totalCost) * 100 : 0;

    res.json({
      portfolio,
      holdings,
      period: {
        startDate: queryStartDate.toISOString(),
        endDate: queryEndDate.toISOString(),
        type: type || 'custom'
      },
      summary
    });

  } catch (error) {
    console.error("Error fetching historical holdings:", error);
    res.status(500).json({ error: "Failed to fetch historical holdings" });
  }
};