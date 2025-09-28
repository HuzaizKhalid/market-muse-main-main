import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  FileText, 
  Calendar, 
  User, 
  Tag,
  Clock,
  Edit2,
  X 
} from "lucide-react";

interface ReportRecordDetailsProps {
  record: any;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (record: any) => void;
}

export const ReportRecordDetails = ({ 
  record, 
  isOpen, 
  onClose, 
  onEdit 
}: ReportRecordDetailsProps) => {
  if (!record) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-800 border-gray-700 max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
          <div className="flex-1">
            <DialogTitle className="text-xl font-semibold text-white pr-8">
              {record.title || 'Untitled Record'}
            </DialogTitle>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-400">
              <div className="flex items-center gap-1">
                <User className="h-4 w-4" />
                <span>{record.createdBy || 'User'}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>Created {formatDateTime(record.createdAt)}</span>
              </div>
              <Badge className={`capitalize ${getStatusColor(record.status)}`}>
                {record.status || 'draft'}
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => onEdit(record)}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Edit2 className="h-4 w-4 mr-2" />
              Edit
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onClose}
              className="h-8 w-8 p-0 hover:bg-gray-600"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Report Period */}
          <Card className="bg-gray-700/50 border-gray-600 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="h-5 w-5 text-blue-400" />
              <h3 className="font-semibold text-white">Report Period</h3>
            </div>
            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Start Date:</span>
                <p className="text-white font-medium">
                  {record.period?.startDate ? formatDate(record.period.startDate) : 'N/A'}
                </p>
              </div>
              <div>
                <span className="text-gray-400">End Date:</span>
                <p className="text-white font-medium">
                  {record.period?.endDate ? formatDate(record.period.endDate) : 'N/A'}
                </p>
              </div>
            </div>
          </Card>

          {/* Description */}
          {record.description && (
            <Card className="bg-gray-700/50 border-gray-600 p-4">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="h-5 w-5 text-green-400" />
                <h3 className="font-semibold text-white">Description</h3>
              </div>
              <p className="text-gray-300 leading-relaxed">{record.description || 'No description available'}</p>
            </Card>
          )}

          {/* Notes */}
          {record.notes && (
            <Card className="bg-gray-700/50 border-gray-600 p-4">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="h-5 w-5 text-orange-400" />
                <h3 className="font-semibold text-white">Notes</h3>
              </div>
              <div className="prose prose-invert max-w-none">
                <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">{record.notes || 'No notes available'}</p>
              </div>
            </Card>
          )}

          {/* Tags */}
          {record.tags && record.tags.length > 0 && (
            <Card className="bg-gray-700/50 border-gray-600 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Tag className="h-5 w-5 text-purple-400" />
                <h3 className="font-semibold text-white">Tags</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {record.tags.map((tag, index) => (
                  <Badge 
                    key={index} 
                    variant="outline" 
                    className="border-gray-600 text-gray-300 bg-gray-700/30"
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            </Card>
          )}

          {/* Metadata */}
          <Card className="bg-gray-700/50 border-gray-600 p-4">
            <h3 className="font-semibold text-white mb-3">Metadata</h3>
            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Record ID:</span>
                <p className="text-white font-mono text-xs">{record._id}</p>
              </div>
              <div>
                <span className="text-gray-400">Portfolio ID:</span>
                <p className="text-white font-mono text-xs">{record.portfolioId}</p>
              </div>
              <div>
                <span className="text-gray-400">Report Type:</span>
                <p className="text-white capitalize">{record.type}</p>
              </div>
              <div>
                <span className="text-gray-400">Last Updated:</span>
                <p className="text-white">{formatDateTime(record.updatedAt)}</p>
              </div>
            </div>
          </Card>

          {/* Portfolio Data Snapshot (if available) */}
          {record.portfolioData && (
            <Card className="bg-gray-700/50 border-gray-600 p-4">
              <h3 className="font-semibold text-white mb-3">Portfolio Data Snapshot</h3>
              <div className="bg-gray-800 rounded p-3 overflow-x-auto">
                <pre className="text-xs text-gray-300">
                  {JSON.stringify(record.portfolioData, null, 2)}
                </pre>
              </div>
            </Card>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-2 pt-4 border-t border-gray-700">
          <Button
            variant="outline"
            onClick={onClose}
            className="border-gray-600 text-gray-300 hover:bg-gray-700"
          >
            Close
          </Button>
          <Button
            onClick={() => onEdit(record)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Edit2 className="h-4 w-4 mr-2" />
            Edit Record
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};