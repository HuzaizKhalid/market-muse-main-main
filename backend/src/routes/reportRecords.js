import express from "express";
import {
  createReportRecord,
  getReportRecords,
  getReportRecord,
  updateReportRecord,
  deleteReportRecord
} from "../controllers/reportRecordsController.js";

const router = express.Router();

// CRUD operations for report records
router.post("/", createReportRecord);
router.get("/portfolio/:portfolioId", getReportRecords);
router.get("/:id", getReportRecord);
router.put("/:id", updateReportRecord);
router.delete("/:id", deleteReportRecord);

export default router;