import { useParams, Link, useNavigate } from "react-router-dom";
import { useState } from "react";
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
import { Separator } from "@/components/ui/separator";
import { ChevronLeft, RefreshCw, TrendingUp, TrendingDown, BarChart3, Wifi, WifiOff, PieChart, FileText, Briefcase, Plus, Edit, Eye } from 'lucide-react';
import { useWeeklyReport, useMonthlyReport } from '@/hooks/useReports';
import { useLivePrices } from '@/hooks/useLivePrices';
import { useCreateReportRecord, useUpdateReportRecord } from '@/hooks/useReportRecords';
import { ReportRecordModal } from '@/components/ReportRecordModal';
import { ReportRecordsList } from '@/components/ReportRecordsList';
import { ReportRecordDetails } from '@/components/ReportRecordDetails';
import { toast } from "sonner";


export default function ReportDetail() {
  const { type, portfolioId, portfolioName } = useParams();
  const navigate = useNavigate();
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  
  // Record details state
  const [viewingRecord, setViewingRecord] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  
  // Mutations
  const createMutation = useCreateReportRecord();
  const updateMutation = useUpdateReportRecord();
  
  // Fetch data based on report type
  const weeklyReport = useWeeklyReport(portfolioId || '');
  const monthlyReport = useMonthlyReport(portfolioId || '');
  const { isConnected } = useLivePrices();

  const currentReport = type === 'weekly' ? weeklyReport : monthlyReport;
  const reportData = currentReport.data;

  // Extract data from API response
  const portfolio = reportData?.portfolio || { name: portfolioName };
  const summary = reportData?.summary || { totalInvested: 0, totalValue: 0, totalGainLoss: 0, totalGainLossPercent: 0, totalTransactions: 0 };
  const performance = reportData?.performance || { bestPerformer: { symbol: 'N/A', gainLossPercent: 0 }, worstPerformer: { symbol: 'N/A', gainLossPercent: 0 }, largestHolding: { symbol: 'N/A', allocation: 0 } };
  const holdings = reportData?.holdings || [];
  const periodData = reportData?.weeklyData || reportData?.monthlyData || [];

  const currentDate = new Date();
  const reportDate = currentDate.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  });

  const periodStart = new Date(currentDate.getTime() - (type === 'weekly' ? 7 : 30) * 24 * 60 * 60 * 1000);
  const periodEnd = currentDate;
  const periodRange = `${periodStart.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })} - ${periodEnd.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}`;

  // Current period for modal
  const currentPeriod = {
    startDate: periodStart.toISOString().split('T')[0],
    endDate: periodEnd.toISOString().split('T')[0],
  };

  // Handle report record actions
  const handleAddRecord = () => {
    setEditingRecord(null);
    setIsModalOpen(true);
  };

  const handleEditRecord = (record) => {
    setEditingRecord(record);
    setIsModalOpen(true);
  };

  const handleSaveRecord = async (data) => {
    try {
      if (data.id) {
        // Update existing record
        await updateMutation.mutateAsync(data);
      } else {
        // Create new record
        await createMutation.mutateAsync(data);
      }
      setIsModalOpen(false);
      setEditingRecord(null);
    } catch (error) {
      // Error handling is done in the modal
      throw error;
    }
  };

  // Handle record viewing
  const handleViewRecord = (record) => {
    setViewingRecord(record);
    setIsDetailsOpen(true);
  };

  const handleCloseDetails = () => {
    setIsDetailsOpen(false);
    setViewingRecord(null);
  };

  const handleEditFromDetails = (record) => {
    setIsDetailsOpen(false);
    setViewingRecord(null);
    setEditingRecord(record);
    setIsModalOpen(true);
  };

  const benchmarks = {
    weekly: { btc: 2.1, eth: 4.5, sp500: 1.2 },
    monthly: { btc: 8.2, eth: 12.4, sp500: 3.1 }
  };

  const currentBenchmarks = benchmarks[type] || benchmarks.weekly;

  if (currentReport.isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white">
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 animate-spin" />
            <span>Loading {type} report...</span>
          </div>
        </div>
      </div>
    );
  }

  if (currentReport.error) {
    return (
      <div className="min-h-screen bg-gray-900 text-white">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-red-500 mb-4">Error loading report: {currentReport.error}</p>
            <button
              onClick={currentReport.refetch}
              className="bg-green-600 text-white hover:bg-green-700 px-4 py-2 rounded-md"
            >
              Retry
            </button>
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
              <button
                onClick={() => navigate(-1)}
                className="p-2 hover:bg-gray-700 rounded-lg transition"
              >
                <ChevronLeft size={24} />
              </button>
              <div>
                <h1 className="text-2xl font-bold">
                  {type === 'weekly' ? 'Weekly' : 'Monthly'} Report
                </h1>
                <p className="text-gray-400">Portfolio: {portfolio.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-gray-400">Period: {periodRange}</p>
                <p className="text-sm text-gray-400">Generated: {reportDate}</p>
                <div className="flex items-center gap-2 mt-1">
                  {isConnected ? (
                    <>
                      <Wifi size={14} className="text-green-400" />
                      <span className="text-xs text-green-400">Live Data</span>
                    </>
                  ) : (
                    <>
                      <WifiOff size={14} className="text-red-400" />
                      <span className="text-xs text-red-400">Offline</span>
                    </>
                  )}
                </div>
              </div>
              <button
                onClick={currentReport.refetch}
                className="p-2 hover:bg-gray-700 rounded-lg transition"
              >
                <RefreshCw size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Add/Edit Report Record Buttons */}
        <div className="flex justify-center gap-3 mb-8">
          <Button 
            onClick={handleAddRecord}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Report Record
          </Button>
          <Button 
            onClick={() => handleEditRecord(null)}
            variant="outline"
            className="border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white"
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit Current Report
          </Button>
        </div>

        {/* Portfolio Snapshot */}
        <div className="bg-gray-800 rounded-xl p-6 mb-8" style={{ backgroundColor: '#1A1B1E' }}>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-green-400" />
            Portfolio Snapshot
          </h2>
          <div className="flex justify-between rounded-lg p-4" style={{ backgroundColor: '#1A1B1E' }}>
            <div className="text-center flex-1 mx-2">
              <p className="text-gray-400 text-sm mb-2">Starting Value</p>
              <p className="text-2xl font-bold">${summary.totalInvested.toLocaleString()}</p>
            </div>
            <div className="text-center flex-1 mx-2">
              <p className="text-gray-400 text-sm mb-2">Ending Value</p>
              <p className="text-2xl font-bold">${summary.totalValue.toLocaleString()}</p>
            </div>
            <div className="text-center flex-1 mx-2">
              <p className="text-gray-400 text-sm mb-2">
                {type === 'weekly' ? 'Weekly' : 'Monthly'} P/L
              </p>
              <p
                className="text-2xl font-bold"
                style={{ color: summary.totalGainLoss >= 0 ? '#4ade80' : '#f87171' }}
              >
                {summary.totalGainLoss >= 0 ? '+' : ''}${summary.totalGainLoss.toLocaleString()} ({summary.totalGainLossPercent >= 0 ? '+' : ''}{summary.totalGainLossPercent.toFixed(1)}%)
              </p>
            </div>
          </div>
          {/* Benchmarks Section */}
          <div className="bg-gray-800 rounded-xl p-6 mb-8" style={{ backgroundColor: '#1A1B1E' }}>
            <h2 className="text-xl font-semibold mb-6">Benchmarks ({type === 'weekly' ? 'Weekly' : 'Monthly'} Return)</h2>
            <div className="flex justify-between gap-4">
              <div className="bg-gray-700 rounded-lg p-4 text-center flex-1 mx-0.5" style={{ backgroundColor: '#212529' }}>
                <p className="text-gray-400 text-sm mb-2">BTC</p>
                <p
                  className="text-xl font-bold"
                  style={{ color: currentBenchmarks.btc >= 0 ? '#4ade80' : '#f87171' }}
                >
                  {currentBenchmarks.btc >= 0 ? '+' : ''}{currentBenchmarks.btc}%
                </p>
              </div>
              <div className="bg-gray-700 rounded-lg p-4 text-center flex-1 mx-0.5" style={{ backgroundColor: '#212529' }}>
                <p className="text-gray-400 text-sm mb-2">ETH</p>
                <p
                  className="text-xl font-bold"
                  style={{ color: currentBenchmarks.eth >= 0 ? '#4ade80' : '#f87171' }}
                >
                  {currentBenchmarks.eth >= 0 ? '+' : ''}{currentBenchmarks.eth}%
                </p>
              </div>
              <div className="bg-gray-700 rounded-lg p-4 text-center flex-1 mx-0.5" style={{ backgroundColor: '#212529' }}>
                <p className="text-gray-400 text-sm mb-2">S&P500</p>
                <p
                  className="text-xl font-bold"
                  style={{ color: currentBenchmarks.sp500 >= 0 ? '#4ade80' : '#f87171' }}
                >
                  {currentBenchmarks.sp500 >= 0 ? '+' : ''}{currentBenchmarks.sp500}%
                </p>
              </div>
            </div>
          </div>
        </div>



        {/* Performance Overview */}
        <div className="bg-gray-800 rounded-xl p-6 mb-8" style={{ backgroundColor: '#1A1B1E' }}>
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <span className="text-yellow-400">⚡</span>
            Performance Overview
          </h2>
          <div className="flex justify-between gap-6">
            <div className="bg-gray-700 rounded-lg p-4 text-center">
              <p className="text-gray-400 text-sm mb-2">Best Performer</p>
              <div className="flex items-center justify-center gap-2">
                <TrendingUp
                  className="h-4 w-4"
                  style={{ color: performance.bestPerformer.gainLossPercent >= 0 ? '#4ade80' : '#f87171' }}
                />
                <p
                  className="font-semibold text-lg"
                  style={{ color: performance.bestPerformer.gainLossPercent >= 0 ? '#4ade80' : '#f87171' }}
                >
                  {performance.bestPerformer.symbol} ({performance.bestPerformer.gainLossPercent >= 0 ? '+' : ''}{performance.bestPerformer.gainLossPercent.toFixed(1)}%)
                </p>
              </div>
            </div>
            <div className="bg-gray-700 rounded-lg p-4 text-center">
              <p className="text-gray-400 text-sm mb-2">Worst Performer</p>
              <div className="flex items-center justify-center gap-2">
                <TrendingDown
                  className="h-4 w-4"
                  style={{ color: performance.worstPerformer.gainLossPercent >= 0 ? '#4ade80' : '#f87171' }}
                />
                <p
                  className="font-semibold text-lg"
                  style={{ color: performance.worstPerformer.gainLossPercent >= 0 ? '#4ade80' : '#f87171' }}
                >
                  {performance.worstPerformer.symbol} ({performance.worstPerformer.gainLossPercent >= 0 ? '+' : ''}{performance.worstPerformer.gainLossPercent.toFixed(1)}%)
                </p>
              </div>
            </div>
            <div className="bg-gray-700 rounded-lg p-4 text-center">
              <p className="text-gray-400 text-sm mb-2">Largest Holding</p>
              <p className="text-white font-semibold text-lg">
                {performance.largestHolding.symbol} ({performance.largestHolding.allocation.toFixed(0)}% of portfolio)
              </p>
            </div>
          </div>
        </div>

        {/* Holdings Breakdown */}
        <div className="bg-gray-800 rounded-xl p-6 mb-8" style={{ backgroundColor: '#1A1B1E' }}>
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <PieChart className="h-5 w-5 text-blue-400" />
            Holdings Breakdown
          </h2>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-gray-700">
                  <TableHead className="text-gray-300">Symbol</TableHead>
                  <TableHead className="text-gray-300">Start Value</TableHead>
                  <TableHead className="text-gray-300">End Value</TableHead>
                  <TableHead className="text-gray-300">
                    {type === 'weekly' ? 'Weekly %' : 'Monthly %'}
                  </TableHead>
                  <TableHead className="text-gray-300">Contribution to P/L</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holdings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="p-4 text-center text-gray-400">
                      No holdings data available for this portfolio
                    </TableCell>
                  </TableRow>
                ) : (
                  holdings.map((holding, index) => (
                    <TableRow key={index} className="border-gray-700">
                      <TableCell className="font-medium">{holding.symbol}</TableCell>
                      <TableCell>${holding.totalInvested.toLocaleString()}</TableCell>
                      <TableCell>${holding.currentValue.toLocaleString()}</TableCell>
                      <TableCell
                        className="font-medium"
                        style={{ color: holding.gainLossPercent >= 0 ? '#4ade80' : '#f87171' }}
                      >
                        {holding.gainLossPercent >= 0 ? '+' : ''}{holding.gainLossPercent.toFixed(1)}%
                      </TableCell>
                      <TableCell
                        className="font-medium"
                        style={{ color: holding.gainLoss >= 0 ? '#4ade80' : '#f87171' }}
                      >
                        {holding.gainLoss >= 0 ? '+' : ''}${holding.gainLoss.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Allocation Snapshot */}
        <div className="bg-gray-800 rounded-xl p-6 mb-8">
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <span className="text-yellow-400">🪙</span>
            Allocation Snapshot
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {holdings.length === 0 ? (
              <div className="col-span-full text-center text-gray-400">
                No allocation data available
              </div>
            ) : (
              <>
                {holdings.slice(0, 6).map((holding, index) => (
                  <div key={index} className=" flex flex-row justify-between items-center bg-gray-700 rounded-lg p-3 text-center" style={{ backgroundColor: '#212529' }}>
                    <p className="text-white font-medium text-sm">{holding.symbol}</p>
                    <div className="flex items-center gap-2">
                      <p className="text-white font-bold text-lg">{holding.allocation.toFixed(0)}%</p>
                      <span
                        className="text-xs font-medium"
                        style={{ color: holding.gainLossPercent >= 0 ? '#4ade80' : '#f87171' }}
                      >
                        {holding.gainLossPercent >= 0 ? '+' : ''}{holding.gainLossPercent.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))}
                {holdings.length > 6 && (
                  <div className=" flex flex-col justify-center items-center bg-gray-700 rounded-lg p-3 text-center">
                    <p className="text-white font-medium text-sm">Others</p>
                    <p className="text-white font-bold text-lg">35%</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Market Recap */}
        <div className="bg-gray-800 rounded-xl p-6 mb-8" style={{ backgroundColor: '#1A1B1E' }}>
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-gray-400" />
            Market Recap
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-medium mb-3 text-white">Crypto:</h3>
              <ul className="space-y-2 text-sm text-gray-300">
                <li>• BTC ETF inflows positive for 3rd straight week.</li>
                <li>• ETH gas fees hit 3-month low.</li>
                <li>• Solana ecosystem sees 15% TVL growth.</li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-medium mb-3 text-white">Stocks/Macro:</h3>
              <ul className="space-y-2 text-sm text-gray-300">
                <li>• Fed hints at possible rate cuts in Q4.</li>
                <li>• Tech stocks drive Nasdaq to +2.4% weekly gain.</li>
                <li>• Crude oil prices fall 4%, easing inflation concerns.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Report Records Management */}
        <ReportRecordsList
          portfolioId={portfolioId || ''}
          portfolioName={typeof portfolio.name === 'string' ? portfolio.name : portfolioName || 'Unknown Portfolio'}
          reportType={type}
          onAddRecord={handleAddRecord}
          onEditRecord={handleEditRecord}
          onViewRecord={handleViewRecord}
        />

        {/* Closing Summary */}
        <div className="bg-gray-800 rounded-xl p-6 mt-8" style={{ backgroundColor: '#1A1B1E' }}>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5 text-purple-400" />
            Closing Summary
          </h2>
          <p className="text-gray-300 leading-relaxed">
            This {type === 'weekly' ? 'week' : 'month'}, the portfolio
            <span
              className="font-semibold"
              style={{ color: summary.totalGainLossPercent >= 0 ? '#4ade80' : '#f87171' }}
            >
              {summary.totalGainLossPercent >= 0 ? ' gained +' : ' lost '}{Math.abs(summary.totalGainLossPercent).toFixed(2)}%
            </span>,
            {summary.totalGainLossPercent > currentBenchmarks.btc ? ' outperforming' : ' underperforming'} BTC
            <span style={{ color: currentBenchmarks.btc >= 0 ? '#4ade80' : '#f87171' }}>
              ({currentBenchmarks.btc >= 0 ? '+' : ''}{currentBenchmarks.btc}%)
            </span>
            and the S&P500
            <span style={{ color: currentBenchmarks.sp500 >= 0 ? '#4ade80' : '#f87171' }}>
              ({currentBenchmarks.sp500 >= 0 ? '+' : ''}{currentBenchmarks.sp500}%)
            </span>,
            while {summary.totalGainLossPercent > currentBenchmarks.eth ? 'outperforming' : 'trailing'} ETH
            <span style={{ color: currentBenchmarks.eth >= 0 ? '#4ade80' : '#f87171' }}>
              ({currentBenchmarks.eth >= 0 ? '+' : ''}{currentBenchmarks.eth}%)
            </span>.
          </p>
        </div>
      </div>
      
      {/* Report Record Details Modal */}
      <ReportRecordDetails
        record={viewingRecord}
        isOpen={isDetailsOpen}
        onClose={handleCloseDetails}
        onEdit={handleEditFromDetails}
      />
      
      {/* Report Record Modal */}
      <ReportRecordModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingRecord(null);
        }}
        onSave={handleSaveRecord}
        portfolioId={portfolioId || ''}
        reportType={type}
        initialData={editingRecord}
        currentPeriod={currentPeriod}
      />
    </div>
  );
}
