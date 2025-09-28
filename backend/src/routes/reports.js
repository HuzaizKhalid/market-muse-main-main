import express from "express";
import { getWeeklyReport, getMonthlyReport } from "../controllers/reportsController.js";

const router = express.Router();

router.get("/weekly/:portfolioId", getWeeklyReport);
router.get("/monthly/:portfolioId", getMonthlyReport);

export default router;
