import { useQuery } from "@tanstack/react-query";
import { historicalHoldingsAPI } from "@/services/apiService";

// Types
export interface HistoricalHolding {
  symbol: string;
  name: string;
  type: string;
  quantity: number;
  avgCost: number;
  currentPrice: number;
  currentValue: number;
  totalPnL: number;
  totalPnLPct: number;
  todaysChange: number;
  totalCost: number;
  updatedAt: string;
}

interface HistoricalHoldingsResponse {
  portfolio: {
    _id: string;
    name: string;
    description?: string;
  };
  holdings: HistoricalHolding[];
  period: {
    startDate: string;
    endDate: string;
    type: string;
  };
  summary: {
    totalValue: number;
    totalCost: number;
    totalPnL: number;
    totalPnLPct: number;
    totalHoldings: number;
  };
}

// Get historical holdings for a portfolio
export const useHistoricalHoldings = (
  portfolioId: string,
  params?: { startDate?: string; endDate?: string; type?: 'biweekly' | 'monthly' }
) => {
  return useQuery<HistoricalHoldingsResponse>({
    queryKey: ["historical-holdings", portfolioId, params],
    queryFn: () => historicalHoldingsAPI.getHistoricalHoldings(portfolioId, params),
    enabled: !!portfolioId,
  });
};