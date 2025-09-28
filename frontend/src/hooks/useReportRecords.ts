import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { reportRecordsAPI } from "@/services/apiService";

// Types
export interface ReportRecord {
  _id: string;
  portfolioId: string;
  type: 'weekly' | 'monthly';
  title: string;
  description: string;
  notes?: string;
  tags?: string[];
  period: {
    startDate: string;
    endDate: string;
  };
  metrics?: {
    totalInvested: number;
    totalValue: number;
    gainLoss: number;
    gainLossPercent: number;
    transactions: number;
  };
  status: 'draft' | 'published' | 'archived';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface CreateReportRecordData {
  portfolioId: string;
  type: 'weekly' | 'monthly';
  title: string;
  description: string;
  notes?: string;
  tags?: string[];
  period: {
    startDate: string;
    endDate: string;
  };
  status?: 'draft' | 'published' | 'archived';
}

interface UpdateReportRecordData {
  id: string;
  title?: string;
  description?: string;
  notes?: string;
  tags?: string[];
  period?: {
    startDate: string;
    endDate: string;
  };
  status?: 'draft' | 'published' | 'archived';
}

// Get all report records for a portfolio
export const useReportRecords = (
  portfolioId: string, 
  params?: { type?: 'weekly' | 'monthly'; status?: string; page?: number; limit?: number }
) => {
  return useQuery({
    queryKey: ["report-records", portfolioId, params],
    queryFn: () => reportRecordsAPI.getReportRecords(portfolioId, params),
    enabled: !!portfolioId,
  });
};

// Get a single report record
export const useReportRecord = (id: string) => {
  return useQuery({
    queryKey: ["report-record", id],
    queryFn: () => reportRecordsAPI.getReportRecord(id),
    enabled: !!id,
  });
};

// Create report record mutation
export const useCreateReportRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateReportRecordData) =>
      reportRecordsAPI.createReportRecord(data),
    onSuccess: (_, variables) => {
      // Invalidate and refetch report records for the portfolio
      queryClient.invalidateQueries({
        queryKey: ["report-records", variables.portfolioId],
      });
      
      // Also invalidate all report-records queries to be safe
      queryClient.invalidateQueries({
        queryKey: ["report-records"],
      });
    },
  });
};

// Update report record mutation
export const useUpdateReportRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...updates }: UpdateReportRecordData) =>
      reportRecordsAPI.updateReportRecord(id, updates),
    onSuccess: (data, variables) => {
      // Update the single report record cache
      queryClient.setQueryData(["report-record", variables.id], data);
      
      // Invalidate report records list to refresh
      queryClient.invalidateQueries({
        queryKey: ["report-records"],
      });
    },
  });
};

// Delete report record mutation
export const useDeleteReportRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => reportRecordsAPI.deleteReportRecord(id),
    onSuccess: (_, id) => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: ["report-record", id] });
      
      // Invalidate report records list
      queryClient.invalidateQueries({
        queryKey: ["report-records"],
      });
    },
  });
};