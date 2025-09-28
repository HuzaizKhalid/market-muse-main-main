import { useParams, useNavigate } from "react-router-dom";
import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, RefreshCw, History, Calendar, TrendingUp, TrendingDown } from 'lucide-react';
import { useHistoricalHoldings } from '@/hooks/useHistoricalHoldings';
import { toast } from "sonner";

export default function HistoryDetail() {
  const { type, portfolioId, portfolioName } = useParams();
  const navigate = useNavigate();
  
  // Fetch historical holdings data using the new hook
  const { data: historicalData, isLoading, error, refetch } = useHistoricalHoldings(portfolioId, {
    type: type === 'biweekly' ? 'biweekly' : 'monthly'
  });

  // Extract data from API response
  const holdings = historicalData?.holdings || [];
  const period = historicalData?.period;
  const summary = historicalData?.summary;

  // Calculate date ranges and period info
  const { periodRange, periodDescription } = useMemo(() => {
    if (period) {
      const startDate = new Date(period.startDate);
      const endDate = new Date(period.endDate);
      const range = `${startDate.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })} - ${endDate.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}`;
      const description = type === 'biweekly' ? "Last 2 Weeks" : "Last 30 Days";
      return { periodRange: range, periodDescription: description };
    }
    
    // Fallback if period is not available
    const currentDate = new Date();
    const daysBack = type === 'biweekly' ? 14 : 30;
    const startDate = new Date(currentDate.getTime() - daysBack * 24 * 60 * 60 * 1000);
    const range = `${startDate.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })} - ${currentDate.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}`;
    const description = type === 'biweekly' ? "Last 2 Weeks" : "Last 30 Days";
    
    return { periodRange: range, periodDescription: description };
  }, [period, type]);

  const currentDate = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white">
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 animate-spin" />
            <span>Loading {type} history...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 text-white">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-red-500 mb-4">Error loading history: {error}</p>
            <Button onClick={refetch} className="bg-green-600 hover:bg-green-700">
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(-1)}
                className="p-2 hover:bg-gray-700 rounded-lg transition text-white"
              >
                <ChevronLeft size={24} />
              </Button>
              <div>
                <h1 className="text-2xl font-bold flex items-center gap-2">
                  <History className="h-6 w-6 text-purple-500" />
                  {type === 'biweekly' ? 'Bi-Weekly' : 'Monthly'} History
                </h1>
                <p className="text-gray-400">Portfolio: {portfolioName}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-gray-400">
                  <Calendar className="inline h-4 w-4 mr-1" />
                  Period: {periodRange}
                </p>
                <p className="text-sm text-gray-400">Generated: {currentDate}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={refetch}
                className="p-2 hover:bg-gray-700 rounded-lg transition text-white"
              >
                <RefreshCw size={20} />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Period Summary */}
        <Card className="bg-gray-800 border-gray-700 p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
            <History className="h-5 w-5 text-purple-500" />
            {periodDescription} Portfolio Holdings
          </h2>
          <p className="text-gray-300">
            Showing portfolio holdings for the period: <span className="font-semibold text-purple-400">{periodRange}</span>
          </p>
          <p className="text-sm text-gray-400 mt-2">
            Total holdings: {holdings.length} assets
          </p>
        </Card>

        {/* Holdings Table */}
        <Card className="bg-gray-800 border-gray-700">
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-white">Holdings Details</h3>
            
            {holdings.length === 0 ? (
              <div className="text-center py-12">
                <History className="h-12 w-12 text-gray-500 mx-auto mb-4" />
                <p className="text-gray-400">No holdings found for this period</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-gray-700 hover:bg-gray-700/50">
                      <TableHead className="text-gray-300">Asset</TableHead>
                      <TableHead className="text-gray-300">Type</TableHead>
                      <TableHead className="text-gray-300 text-right">Quantity</TableHead>
                      <TableHead className="text-gray-300 text-right">Avg Cost</TableHead>
                      <TableHead className="text-gray-300 text-right">Current Price</TableHead>
                      <TableHead className="text-gray-300 text-right">Market Value</TableHead>
                      <TableHead className="text-gray-300 text-right">Total P&L</TableHead>
                      <TableHead className="text-gray-300 text-right">% Change</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {holdings.map((holding, index) => {
                      const isPositive = holding.totalPnL >= 0;
                      return (
                        <TableRow key={index} className="border-gray-700 hover:bg-gray-700/30">
                          <TableCell className="font-medium">
                            <div>
                              <div className="text-white font-semibold">{holding.symbol}</div>
                              <div className="text-sm text-gray-400">{holding.name}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                              {holding.type}
                            </span>
                          </TableCell>
                          <TableCell className="text-right text-gray-300">
                            {holding.quantity?.toFixed(4)}
                          </TableCell>
                          <TableCell className="text-right text-gray-300">
                            ${holding.avgCost?.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right text-gray-300">
                            ${holding.currentPrice?.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right text-gray-300 font-semibold">
                            ${holding.currentValue?.toFixed(2)}
                          </TableCell>
                          <TableCell className={`text-right font-semibold flex items-center justify-end gap-1 ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                            {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                            {isPositive ? '+' : ''}${holding.totalPnL?.toFixed(2)}
                          </TableCell>
                          <TableCell className={`text-right font-semibold ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                            {isPositive ? '+' : ''}{holding.totalPnLPct?.toFixed(2)}%
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </Card>

        {/* Summary Stats */}
        {holdings.length > 0 && summary && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <Card className="bg-gray-800 border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Total Holdings</p>
                  <p className="text-2xl font-bold text-white">{summary.totalHoldings}</p>
                </div>
                <History className="h-8 w-8 text-purple-500" />
              </div>
            </Card>

            <Card className="bg-gray-800 border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Total Value</p>
                  <p className="text-2xl font-bold text-white">
                    ${summary.totalValue.toFixed(2)}
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </Card>

            <Card className="bg-gray-800 border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Total P&L</p>
                  <p className={`text-2xl font-bold ${summary.totalPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {summary.totalPnL >= 0 ? '+' : ''}
                    ${summary.totalPnL.toFixed(2)}
                  </p>
                </div>
                {summary.totalPnL >= 0 ? 
                  <TrendingUp className="h-8 w-8 text-green-500" /> : 
                  <TrendingDown className="h-8 w-8 text-red-500" />
                }
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}