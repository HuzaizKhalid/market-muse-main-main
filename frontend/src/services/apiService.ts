/* eslint-disable @typescript-eslint/no-explicit-any */
// after (Vite)
const rawBase =
  (import.meta.env.VITE_API_BASE_URL as string) || "http://localhost:4000";
export const API_BASE_URL = rawBase.replace(/\/$/, "") + "/api";

// Helper function
const apiCall = async (endpoint: string, options?: RequestInit) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });

    if (!response.ok) {
      let errorMessage = `API call failed: ${response.status} ${response.statusText}`;
      let errorCode = "API_ERROR";

      try {
        const data = await response.json();
        errorMessage = data.message || data.error || errorMessage;
        errorCode = data.code || errorCode;
      } catch {
        // Ignore JSON parsing errors
      }

      const error = new Error(errorMessage);
      (error as any).code = errorCode;
      throw error;
    }

    return response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Network error occurred");
  }
};

// ---------------- Portfolio / Holdings ----------------
export const portfolioAPI = {
  // All portfolios
  getPortfolios: () => apiCall("/portfolios"),

  // Holdings (new unified route you mounted)
  getPortfolioHoldings: (portfolioId: string) =>
    apiCall(`/holdings?portfolioId=${encodeURIComponent(portfolioId)}`),

  // Global holdings (all portfolios)
  getGlobalHoldings: () => apiCall(`/holdings`),

  // Summary (reuse holdings.kpis or a summary endpoint if you keep one)
  getPortfolioSummary: (portfolioId: string) =>
    apiCall(`/holdings?portfolioId=${encodeURIComponent(portfolioId)}`),

  // Global summary (all portfolios)
  getGlobalSummary: () => apiCall(`/holdings`),
};

// ---------------- Transactions ----------------
export const transactionAPI = {
  // List all transactions for a portfolio (optional filter by symbol)
  getTransactions: (portfolioId: string, symbol?: string) =>
    apiCall(
      `/transactions?portfolioId=${encodeURIComponent(portfolioId)}${
        symbol ? `&symbol=${encodeURIComponent(symbol)}` : ""
      }`
    ),

  // Create transaction
  createTransaction: (transaction: any) =>
    apiCall("/transactions", {
      method: "POST",
      body: JSON.stringify(transaction),
    }),

  // Update
  updateTransaction: (id: string, updates: any) =>
    apiCall(`/transactions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    }),

  // Delete
  deleteTransaction: (id: string) =>
    apiCall(`/transactions/${id}`, { method: "DELETE" }),
};

// ---------------- News ----------------
export const newsAPI = {
  getMarketNews: () => apiCall("/news"),
  getStockNews: (symbol: string) => apiCall(`/news/${symbol}`),
};

// ---------------- Valid Symbols ----------------
export const validSymbolsAPI = {
  // Get all valid symbols with optional search
  getValidSymbols: (searchTerm = "") =>
    apiCall(`/valid-symbols?search=${encodeURIComponent(searchTerm)}`),

  // Validate a symbol
  validateSymbol: (symbol: string, assetType?: string) =>
    apiCall("/valid-symbols/validate", {
      method: "POST",
      body: JSON.stringify({ symbol, assetType }),
    }),
};

// ---------------- Snapshots ----------------
export const snapshotAPI = {
  // Get all snapshots for a portfolio
  getSnapshots: (portfolioId: string) =>
    apiCall(`/snapshots/${encodeURIComponent(portfolioId)}`),

  // Get global snapshots (aggregated across all portfolios)
  getGlobalSnapshots: () => apiCall(`/snapshots`),
};

// ---------------- Prices ----------------
export const priceAPI = {
  getLatestPrice: (symbols: string[], type?: string) =>
    apiCall("/prices/latest", {
      method: "POST",
      body: JSON.stringify({ symbols, type }),
    }),
};

// ---------------- Reports ----------------
export const reportsAPI = {
  // Get weekly report for a portfolio
  getWeeklyReport: (portfolioId: string) =>
    apiCall(`/reports/weekly/${encodeURIComponent(portfolioId)}`),

  // Get monthly report for a portfolio
  getMonthlyReport: (portfolioId: string) =>
    apiCall(`/reports/monthly/${encodeURIComponent(portfolioId)}`),
};

// ---------------- Report Records ----------------
export const reportRecordsAPI = {
  // Create a new report record
  createReportRecord: (reportRecord: any) =>
    apiCall("/report-records", {
      method: "POST",
      body: JSON.stringify(reportRecord),
    }),

  // Get all report records for a portfolio
  getReportRecords: (portfolioId: string, params?: { type?: string; status?: string; page?: number; limit?: number }) => {
    const queryParams = new URLSearchParams();
    if (params?.type) queryParams.append('type', params.type);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    
    const queryString = queryParams.toString();
    return apiCall(`/report-records/portfolio/${encodeURIComponent(portfolioId)}${queryString ? `?${queryString}` : ''}`);
  },

  // Get a single report record
  getReportRecord: (id: string) =>
    apiCall(`/report-records/${encodeURIComponent(id)}`),

  // Update a report record
  updateReportRecord: (id: string, updates: any) =>
    apiCall(`/report-records/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    }),

  // Delete a report record
  deleteReportRecord: (id: string) =>
    apiCall(`/report-records/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};

// ---------------- Historical Holdings ----------------
export const historicalHoldingsAPI = {
  // Get historical holdings for a portfolio
  getHistoricalHoldings: (portfolioId: string, params?: { startDate?: string; endDate?: string; type?: 'biweekly' | 'monthly' }) => {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);
    if (params?.type) queryParams.append('type', params.type);
    
    const queryString = queryParams.toString();
    return apiCall(`/historical-holdings/${encodeURIComponent(portfolioId)}${queryString ? `?${queryString}` : ''}`);
  },
};
