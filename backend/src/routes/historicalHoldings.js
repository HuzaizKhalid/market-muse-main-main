import express from "express";
import { getHistoricalHoldings } from "../controllers/historicalHoldingsController.js";

const router = express.Router();

// Get historical holdings for a portfolio
router.get("/:portfolioId", getHistoricalHoldings);

export default router;