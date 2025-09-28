import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { X, Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";

const formSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be less than 200 characters"),
  description: z.string().min(1, "Description is required").max(1000, "Description must be less than 1000 characters"),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
});

interface ReportRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  portfolioId: string;
  reportType: 'weekly' | 'monthly';
  initialData?: {
    id?: string;
    title?: string;
    description?: string;
    notes?: string;
    tags?: string[];
    period?: { startDate: string; endDate: string };
    status?: string;
  };
  currentPeriod: { startDate: string; endDate: string };
}

export const ReportRecordModal = ({
  isOpen,
  onClose,
  onSave,
  portfolioId,
  reportType,
  initialData,
  currentPeriod,
}: ReportRecordModalProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>(initialData?.tags || []);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initialData?.title || `${reportType === 'weekly' ? 'Weekly' : 'Monthly'} Report`,
      description: initialData?.description || '',
      notes: initialData?.notes || '',
      tags: initialData?.tags || [],
      startDate: initialData?.period?.startDate || currentPeriod.startDate,
      endDate: initialData?.period?.endDate || currentPeriod.endDate,
      status: (initialData?.status as any) || 'published',
    },
  });

  // Reset form when initialData changes
  useEffect(() => {
    if (initialData) {
      form.reset({
        title: initialData.title || `${reportType === 'weekly' ? 'Weekly' : 'Monthly'} Report`,
        description: initialData.description || '',
        notes: initialData.notes || '',
        tags: initialData.tags || [],
        startDate: initialData.period?.startDate || currentPeriod.startDate,
        endDate: initialData.period?.endDate || currentPeriod.endDate,
        status: (initialData.status as any) || 'published',
      });
      setTags(initialData.tags || []);
    } else {
      form.reset({
        title: `${reportType === 'weekly' ? 'Weekly' : 'Monthly'} Report`,
        description: '',
        notes: '',
        tags: [],
        startDate: currentPeriod.startDate,
        endDate: currentPeriod.endDate,
        status: 'published',
      });
      setTags([]);
    }
  }, [initialData, reportType, currentPeriod, form]);

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      const newTags = [...tags, tagInput.trim()];
      setTags(newTags);
      form.setValue('tags', newTags);
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    const newTags = tags.filter(tag => tag !== tagToRemove);
    setTags(newTags);
    form.setValue('tags', newTags);
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    try {
      const reportRecordData = {
        ...values,
        portfolioId,
        type: reportType,
        tags,
        period: {
          startDate: values.startDate,
          endDate: values.endDate,
        },
      };

      if (initialData?.id) {
        // Update existing record
        await onSave({ id: initialData.id, ...reportRecordData });
        toast.success("Report record updated successfully");
      } else {
        // Create new record
        await onSave(reportRecordData);
        toast.success("Report record created successfully");
      }

      onClose();
    } catch (error: any) {
      toast.error(error?.message || "Failed to save report record");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.target === e.currentTarget) {
      e.preventDefault();
      addTag();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {initialData?.id ? 'Edit' : 'Add'} {reportType === 'weekly' ? 'Weekly' : 'Monthly'} Report Record
          </DialogTitle>
          <DialogDescription>
            {initialData?.id 
              ? 'Update the details of this report record.'
              : 'Create a new report record to save key insights and observations.'
            }
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Title */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title *</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder={`${reportType === 'weekly' ? 'Weekly' : 'Monthly'} Report - [Key Insight]`} 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description *</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Summarize the key findings, performance highlights, and important observations..."
                      rows={4}
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Period */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Date *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <FormLabel>Tags</FormLabel>
              <div className="flex gap-2">
                <Input
                  placeholder="Add a tag..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <Button type="button" onClick={addTag} size="sm">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags.map((tag, index) => (
                    <Badge key={index} variant="secondary" className="flex items-center gap-1">
                      {tag}
                      <X 
                        className="h-3 w-3 cursor-pointer" 
                        onClick={() => removeTag(tag)}
                      />
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Additional Notes</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Any additional notes, action items, or detailed analysis..."
                      rows={3}
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Status */}
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <FormControl>
                    <select 
                      className="w-full h-10 rounded-md border bg-background px-3"
                      {...field}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="archived">Archived</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {initialData?.id ? 'Update' : 'Create'} Record
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};