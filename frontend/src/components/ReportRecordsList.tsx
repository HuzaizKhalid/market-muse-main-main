import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  Edit2, 
  Trash2, 
  Calendar, 
  User, 
  Tag,
  Eye,
  Plus 
} from "lucide-react";
import { useReportRecords, useDeleteReportRecord } from "@/hooks/useReportRecords";
import { toast } from "sonner";

interface ReportRecordsListProps {
  portfolioId: string;
  portfolioName: string;
  reportType: 'weekly' | 'monthly';
  onAddRecord: () => void;
  onEditRecord: (record: any) => void;
  onViewRecord: (record: any) => void;
}

export const ReportRecordsList = ({ 
  portfolioId, 
  portfolioName, 
  reportType, 
  onAddRecord, 
  onEditRecord, 
  onViewRecord 
}: ReportRecordsListProps) => {
  const { data: recordsData, isLoading, error } = useReportRecords(portfolioId, { type: reportType });
  const deleteMutation = useDeleteReportRecord();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const records = recordsData?.reportRecords || [];

  const handleDelete = async (recordId: string) => {
    setDeletingId(recordId);
    try {
      await deleteMutation.mutateAsync(recordId);
      toast.success("Report record deleted successfully");
    } catch (error: any) {
      toast.error(error?.message || "Failed to delete report record");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published': return 'bg-green-100 text-green-800';
      case 'draft': return 'bg-yellow-100 text-yellow-800';
      case 'archived': return 'bg-gray-100 text-gray-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-gray-800 border-gray-700 p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin h-6 w-6 border-2 border-blue-500 border-t-transparent rounded-full"></div>
          <span className="ml-2 text-gray-300">Loading report records...</span>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="bg-gray-800 border-gray-700 p-6">
        <div className="text-center py-8">
          <p className="text-red-400 mb-2">Failed to load report records</p>
          <p className="text-gray-400 text-sm">{error.message}</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="bg-gray-800 border-gray-700">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-400" />
            <h2 className="text-xl font-semibold text-white">
              Saved {reportType === 'weekly' ? 'Weekly' : 'Monthly'} Report Records
            </h2>
          </div>
          <Button
            onClick={onAddRecord}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add New Record
          </Button>
        </div>

        {records.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400 mb-2">No report records found</p>
            <p className="text-sm text-gray-500 mb-4">
              Create your first {reportType} report record to save insights and analysis
            </p>
            <Button
              onClick={onAddRecord}
              variant="outline"
              className="border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create First Record
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-gray-700">
                  <TableHead className="text-gray-300">Title</TableHead>
                  <TableHead className="text-gray-300">Description</TableHead>
                  <TableHead className="text-gray-300">Period</TableHead>
                  <TableHead className="text-gray-300">Status</TableHead>
                  <TableHead className="text-gray-300">Tags</TableHead>
                  <TableHead className="text-gray-300">Created</TableHead>
                  <TableHead className="text-gray-300 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record._id} className="border-gray-700 hover:bg-gray-700/30">
                    <TableCell className="font-medium text-white">
                      <div className="max-w-xs">
                        <p className="font-semibold truncate">{record.title || 'Untitled Record'}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          by {record.createdBy || 'User'}
                        </p>
                      </div>
                    </TableCell>
                    
                    <TableCell className="text-gray-300">
                      <div className="max-w-md">
                        <p className="text-sm line-clamp-2 leading-tight">
                          {record.description || 'No description available'}
                        </p>
                      </div>
                    </TableCell>
                    
                    <TableCell className="text-gray-300">
                      <div className="text-sm">
                        <p className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {record.period?.startDate && record.period?.endDate ? (
                            `${formatDate(record.period.startDate)} - ${formatDate(record.period.endDate)}`
                          ) : (
                            'No period specified'
                          )}
                        </p>
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <Badge className={`capitalize ${getStatusColor(record.status || 'draft')}`}>
                        {record.status || 'draft'}
                      </Badge>
                    </TableCell>
                    
                    <TableCell className="text-gray-300">
                      <div className="flex flex-wrap gap-1">
                        {record.tags?.length > 0 ? (
                          record.tags.slice(0, 2).map((tag, index) => (
                            <Badge key={index} variant="outline" className="text-xs border-gray-600 text-gray-400">
                              {tag}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-gray-500">No tags</span>
                        )}
                        {record.tags?.length > 2 && (
                          <Badge variant="outline" className="text-xs border-gray-600 text-gray-400">
                            +{record.tags.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    
                    <TableCell className="text-gray-300 text-sm">
                      {record.createdAt ? formatDate(record.createdAt) : 'N/A'}
                    </TableCell>
                    
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onViewRecord(record)}
                          className="h-8 w-8 p-0 hover:bg-gray-600"
                        >
                          <Eye className="h-4 w-4 text-blue-400" />
                        </Button>
                        
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onEditRecord(record)}
                          className="h-8 w-8 p-0 hover:bg-gray-600"
                        >
                          <Edit2 className="h-4 w-4 text-green-400" />
                        </Button>
                        
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 hover:bg-gray-600"
                              disabled={deletingId === record._id}
                            >
                              <Trash2 className="h-4 w-4 text-red-400" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="bg-gray-800 border-gray-700">
                            <AlertDialogHeader>
                              <AlertDialogTitle className="text-white">
                                Delete Report Record
                              </AlertDialogTitle>
                              <AlertDialogDescription className="text-gray-300">
                                Are you sure you want to delete "{record.title}"? 
                                This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="border-gray-600 text-gray-300 hover:bg-gray-700">
                                Cancel
                              </AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(record._id)}
                                className="bg-red-600 hover:bg-red-700 text-white"
                                disabled={deletingId === record._id}
                              >
                                {deletingId === record._id ? "Deleting..." : "Delete"}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </Card>
  );
};