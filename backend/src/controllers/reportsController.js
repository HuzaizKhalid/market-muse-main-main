import Transaction from "../models/Transaction.js";
import mongoose from "mongoose";
import { getLatestPrices } from "../services/priceService.js";
import Portfolio from "../models/Portfolio.js";
import { getCachedQuote as getPollerCachedQuote, getAllCachedQuotes as getAllPollerCachedQuotes } from "../jobs/poller.js";

const calculateReport = (transactions, currentPrices, periodKey) => {
  const reportMap = {};

  transactions.forEach(tx => {
    const key = tx[periodKey];
    if (!reportMap[key]) {
      reportMap[key] = {
        totalInvested: 0,
        totalValue: 0,
        gainLoss: 0,
        gainLossPercent: 0,
        transactions: 0,
      };
    }

    const currentPrice = tx.assetType === "cash" ? 1 : (currentPrices[tx.symbol]?.price || tx.price);
    const invested = tx.quantity * tx.price;
    const value = tx.quantity * currentPrice;

    reportMap[key].totalInvested += invested;
    reportMap[key].totalValue += value;
    reportMap[key].gainLoss += (value - invested);
    reportMap[key].transactions++;
  });

  return Object.keys(reportMap).map(key => ({
    period: key,
    ...reportMap[key],
    gainLossPercent: reportMap[key].totalInvested ? (reportMap[key].gainLoss / reportMap[key].totalInvested) * 100 : 0,
  }));
};

const calculateHoldingsData = (transactions, currentPrices) => {
  const holdingsMap = {};

  transactions.forEach(tx => {
    if (tx.assetType === "cash") return;

    if (!holdingsMap[tx.symbol]) {
      holdingsMap[tx.symbol] = {
        symbol: tx.symbol,
        totalQuantity: 0,
        totalInvested: 0,
        currentValue: 0,
        gainLoss: 0,
        gainLossPercent: 0,
        allocation: 0
      };
    }

    const currentPrice = currentPrices[tx.symbol]?.price || tx.price;
    const invested = tx.quantity * tx.price;
    const value = tx.quantity * currentPrice;

    holdingsMap[tx.symbol].totalQuantity += tx.quantity;
    holdingsMap[tx.symbol].totalInvested += invested;
    holdingsMap[tx.symbol].currentValue += value;
  });

  // Calculate totals for allocation
  const totalPortfolioValue = Object.values(holdingsMap).reduce((sum, holding) => sum + holding.currentValue, 0);

  return Object.values(holdingsMap).map(holding => {
    holding.gainLoss = holding.currentValue - holding.totalInvested;
    holding.gainLossPercent = holding.totalInvested > 0 ? (holding.gainLoss / holding.totalInvested) * 100 : 0;
    holding.allocation = totalPortfolioValue > 0 ? (holding.currentValue / totalPortfolioValue) * 100 : 0;
    return holding;
  }).sort((a, b) => b.currentValue - a.currentValue);
};

// Helper function to get biweekly period
const getBiweeklyPeriod = (date) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  
  // Calculate which biweekly period (1-26 per year)
  const startOfYear = new Date(year, 0, 1);
  const daysSinceStart = Math.floor((date - startOfYear) / (1000 * 60 * 60 * 24));
  const biweekNumber = Math.floor(daysSinceStart / 14) + 1;
  
  return `${year}-BW${biweekNumber.toString().padStart(2, "0")}`;
};

export const getWeeklyReport = async (req, res) => {
  try {
    const { portfolioId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(portfolioId)) {
      return res.status(400).json({ error: "Invalid portfolioId" });
    }

    // Get portfolio info
    const portfolio = await Portfolio.findById(portfolioId);
    if (!portfolio) {
      return res.status(404).json({ error: "Portfolio not found" });
    }

    const transactions = await Transaction.find({ portfolioId });
    const symbols = transactions.filter(t => t.assetType !== "cash").map(t => t.symbol);
    // Get live automated prices from poller cache first
    let currentPrices = {};
    const allCachedQuotes = getAllPollerCachedQuotes();
    
    symbols.forEach(symbol => {
      // Try to find cached price for this symbol
      for (const [key, data] of Object.entries(allCachedQuotes)) {
        if (key.startsWith(`${symbol}::`)) {
          currentPrices[symbol] = {
            price: data.price,
            previousClose: data.previousClose,
            change24h: data.change24h,
            currency: data.currency || 'USD'
          };
          break;
        }
      }
    });
    
    // If no cached prices available, fallback to API calls
    if (Object.keys(currentPrices).length === 0 && symbols.length > 0) {
      currentPrices = await getLatestPrices(symbols, "auto");
    }

    transactions.forEach(tx => {
      const date = new Date(tx.executedAt);
      const weekNumber = Math.ceil((date.getDate() + 6 - date.getDay()) / 7);
      tx.week = `${date.getFullYear()}-W${weekNumber.toString().padStart(2, "0")}`;
    });

    const weeklyData = calculateReport(transactions, currentPrices, "week");
    const holdingsData = calculateHoldingsData(transactions, currentPrices);

    // Calculate summary statistics
    const totalInvested = transactions.reduce((sum, tx) => sum + (tx.quantity * tx.price), 0);
    const totalValue = holdingsData.reduce((sum, holding) => sum + holding.currentValue, 0);
    const totalGainLoss = totalValue - totalInvested;
    const totalGainLossPercent = totalInvested > 0 ? (totalGainLoss / totalInvested) * 100 : 0;

    // Find best and worst performers
    const bestPerformer = holdingsData.reduce((best, holding) => 
      holding.gainLossPercent > best.gainLossPercent ? holding : best, 
      { gainLossPercent: -Infinity, symbol: 'N/A' }
    );
    const worstPerformer = holdingsData.reduce((worst, holding) => 
      holding.gainLossPercent < worst.gainLossPercent ? holding : worst, 
      { gainLossPercent: Infinity, symbol: 'N/A' }
    );
    const largestHolding = holdingsData[0] || { symbol: 'N/A', allocation: 0 };

    res.json({
      portfolio: {
        id: portfolio._id,
        name: portfolio.name,
        description: portfolio.description
      },
      summary: {
        totalInvested,
        totalValue,
        totalGainLoss,
        totalGainLossPercent,
        totalTransactions: transactions.length
      },
      performance: {
        bestPerformer,
        worstPerformer,
        largestHolding
      },
      holdings: holdingsData,
      weeklyData
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

export const getMonthlyReport = async (req, res) => {
  try {
    const { portfolioId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(portfolioId)) {
      return res.status(400).json({ error: "Invalid portfolioId" });
    }

    // Get portfolio info
    const portfolio = await Portfolio.findById(portfolioId);
    if (!portfolio) {
      return res.status(404).json({ error: "Portfolio not found" });
    }

    const transactions = await Transaction.find({ portfolioId });
    const symbols = transactions.filter(t => t.assetType !== "cash").map(t => t.symbol);
    // Get live automated prices from poller cache first
    let currentPrices = {};
    const allCachedQuotes = getAllPollerCachedQuotes();
    
    symbols.forEach(symbol => {
      // Try to find cached price for this symbol
      for (const [key, data] of Object.entries(allCachedQuotes)) {
        if (key.startsWith(`${symbol}::`)) {
          currentPrices[symbol] = {
            price: data.price,
            previousClose: data.previousClose,
            change24h: data.change24h,
            currency: data.currency || 'USD'
          };
          break;
        }
      }
    });
    
    // If no cached prices available, fallback to API calls
    if (Object.keys(currentPrices).length === 0 && symbols.length > 0) {
      currentPrices = await getLatestPrices(symbols, "auto");
    }

    transactions.forEach(tx => {
      const date = new Date(tx.executedAt);
      tx.month = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, "0")}`;
    });

    const monthlyData = calculateReport(transactions, currentPrices, "month");
    const holdingsData = calculateHoldingsData(transactions, currentPrices);

    // Calculate summary statistics
    const totalInvested = transactions.reduce((sum, tx) => sum + (tx.quantity * tx.price), 0);
    const totalValue = holdingsData.reduce((sum, holding) => sum + holding.currentValue, 0);
    const totalGainLoss = totalValue - totalInvested;
    const totalGainLossPercent = totalInvested > 0 ? (totalGainLoss / totalInvested) * 100 : 0;

    // Find best and worst performers
    const bestPerformer = holdingsData.reduce((best, holding) => 
      holding.gainLossPercent > best.gainLossPercent ? holding : best, 
      { gainLossPercent: -Infinity, symbol: 'N/A' }
    );
    const worstPerformer = holdingsData.reduce((worst, holding) => 
      holding.gainLossPercent < worst.gainLossPercent ? holding : worst, 
      { gainLossPercent: Infinity, symbol: 'N/A' }
    );
    const largestHolding = holdingsData[0] || { symbol: 'N/A', allocation: 0 };

    res.json({
      portfolio: {
        id: portfolio._id,
        name: portfolio.name,
        description: portfolio.description
      },
      summary: {
        totalInvested,
        totalValue,
        totalGainLoss,
        totalGainLossPercent,
        totalTransactions: transactions.length
      },
      performance: {
        bestPerformer,
        worstPerformer,
        largestHolding
      },
      holdings: holdingsData,
      monthlyData
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

export const getBiweeklyReport = async (req, res) => {
  try {
    const { portfolioId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(portfolioId)) {
      return res.status(400).json({ error: "Invalid portfolioId" });
    }

    const transactions = await Transaction.find({ portfolioId });
    const symbols = transactions.filter(t => t.assetType !== "cash").map(t => t.symbol);
    // Get live automated prices from poller cache first
    let currentPrices = {};
    const allCachedQuotes = getAllPollerCachedQuotes();
    
    symbols.forEach(symbol => {
      // Try to find cached price for this symbol
      for (const [key, data] of Object.entries(allCachedQuotes)) {
        if (key.startsWith(`${symbol}::`)) {
          currentPrices[symbol] = {
            price: data.price,
            previousClose: data.previousClose,
            change24h: data.change24h,
            currency: data.currency || 'USD'
          };
          break;
        }
      }
    });
    
    // If no cached prices available, fallback to API calls
    if (Object.keys(currentPrices).length === 0 && symbols.length > 0) {
      currentPrices = await getLatestPrices(symbols, "auto");
    }

    // Calculate biweekly period for each transaction
    transactions.forEach(tx => {
      const date = new Date(tx.executedAt);
      tx.biweek = getBiweeklyPeriod(date);
    });

    const biweeklyData = calculateReport(transactions, currentPrices, "biweek");
    res.json(biweeklyData);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};