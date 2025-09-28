import ReportRecord from "../models/ReportRecord.js";
import Portfolio from "../models/Portfolio.js";
import mongoose from "mongoose";

// Create a new report record
export const createReportRecord = async (req, res) => {
  try {
    const {
      portfolioId,
      type,
      title,
      description,
      notes = '',
      tags = [],
      period,
      metrics,
      status = 'published'
    } = req.body;

    // Validate portfolioId
    if (!mongoose.Types.ObjectId.isValid(portfolioId)) {
      return res.status(400).json({ error: "Invalid portfolioId" });
    }

    // Check if portfolio exists
    const portfolio = await Portfolio.findById(portfolioId);
    if (!portfolio) {
      return res.status(404).json({ error: "Portfolio not found" });
    }

    // Validate required fields
    if (!type || !title || !description || !period?.startDate || !period?.endDate) {
      return res.status(400).json({ 
        error: "Missing required fields: type, title, description, period.startDate, period.endDate" 
      });
    }

    // Create new report record
    const reportRecord = new ReportRecord({
      portfolioId: new mongoose.Types.ObjectId(portfolioId),
      type,
      title,
      description,
      notes,
      tags: Array.isArray(tags) ? tags : [],
      period: {
        startDate: new Date(period.startDate),
        endDate: new Date(period.endDate)
      },
      metrics: metrics || {},
      status,
      createdBy: req.user?.id || 'user'
    });

    await reportRecord.save();

    // Populate portfolio info for response
    await reportRecord.populate('portfolioId', 'name description');

    res.status(201).json(reportRecord);
  } catch (error) {
    console.error("Error creating report record:", error);
    res.status(500).json({ error: "Failed to create report record" });
  }
};

// Get all report records for a portfolio
export const getReportRecords = async (req, res) => {
  try {
    const { portfolioId } = req.params;
    const { type, status, page = 1, limit = 10 } = req.query;

    if (!mongoose.Types.ObjectId.isValid(portfolioId)) {
      return res.status(400).json({ error: "Invalid portfolioId" });
    }

    // Build query
    const query = { portfolioId: new mongoose.Types.ObjectId(portfolioId) };
    if (type) query.type = type;
    if (status) query.status = status;

    // Execute query with pagination
    const skip = (page - 1) * limit;
    const reportRecords = await ReportRecord.find(query)
      .populate('portfolioId', 'name description')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await ReportRecord.countDocuments(query);

    res.json({
      reportRecords,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Error fetching report records:", error);
    res.status(500).json({ error: "Failed to fetch report records" });
  }
};

// Get a single report record
export const getReportRecord = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid report record ID" });
    }

    const reportRecord = await ReportRecord.findById(id)
      .populate('portfolioId', 'name description');

    if (!reportRecord) {
      return res.status(404).json({ error: "Report record not found" });
    }

    res.json(reportRecord);
  } catch (error) {
    console.error("Error fetching report record:", error);
    res.status(500).json({ error: "Failed to fetch report record" });
  }
};

// Update a report record
export const updateReportRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid report record ID" });
    }

    // Don't allow updating portfolioId or timestamps
    delete updates.portfolioId;
    delete updates.createdAt;
    delete updates.updatedAt;

    // Handle period updates
    if (updates.period) {
      if (updates.period.startDate) {
        updates.period.startDate = new Date(updates.period.startDate);
      }
      if (updates.period.endDate) {
        updates.period.endDate = new Date(updates.period.endDate);
      }
    }

    const reportRecord = await ReportRecord.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    ).populate('portfolioId', 'name description');

    if (!reportRecord) {
      return res.status(404).json({ error: "Report record not found" });
    }

    res.json(reportRecord);
  } catch (error) {
    console.error("Error updating report record:", error);
    res.status(500).json({ error: "Failed to update report record" });
  }
};

// Delete a report record
export const deleteReportRecord = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid report record ID" });
    }

    const reportRecord = await ReportRecord.findByIdAndDelete(id);

    if (!reportRecord) {
      return res.status(404).json({ error: "Report record not found" });
    }

    res.json({ message: "Report record deleted successfully" });
  } catch (error) {
    console.error("Error deleting report record:", error);
    res.status(500).json({ error: "Failed to delete report record" });
  }
};