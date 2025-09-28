import { useState, useEffect } from 'react';
import { reportsAPI } from '@/services/apiService';
import { useLivePrices } from './useLivePrices';

interface ReportData {
  period: string;
  totalInvested: number;
  totalValue: number;
  gainLoss: number;
  gainLossPercent: number;
  transactions: number;
}

interface UseReportsResult {
  data: ReportData[] | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useWeeklyReport = (portfolioId: string): UseReportsResult => {
  const [data, setData] = useState<ReportData[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isConnected } = useLivePrices();

  const fetchData = async () => {
    if (!portfolioId) return;
    
    try {
      setIsLoading(true);
      setError(null);
      const result = await reportsAPI.getWeeklyReport(portfolioId);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch weekly report');
      setData(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [portfolioId]);

  // Auto-refresh when live data is available
  useEffect(() => {
    if (isConnected && data) {
      const interval = setInterval(() => {
        fetchData();
      }, 30000); // Refresh every 30 seconds when live data is connected

      return () => clearInterval(interval);
    }
  }, [isConnected, data]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
  };
};

export const useMonthlyReport = (portfolioId: string): UseReportsResult => {
  const [data, setData] = useState<ReportData[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isConnected } = useLivePrices();

  const fetchData = async () => {
    if (!portfolioId) return;
    
    try {
      setIsLoading(true);
      setError(null);
      const result = await reportsAPI.getMonthlyReport(portfolioId);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch monthly report');
      setData(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [portfolioId]);

  // Auto-refresh when live data is available
  useEffect(() => {
    if (isConnected && data) {
      const interval = setInterval(() => {
        fetchData();
      }, 30000); // Refresh every 30 seconds when live data is connected

      return () => clearInterval(interval);
    }
  }, [isConnected, data]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
  };
};
