"use client";

import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TbTrash, TbRefresh, TbPackageImport, TbAlertCircle, TbCheck, TbClock, TbRotate } from "react-icons/tb";
import { getImportHistory, deleteImportJob, ImportJob } from "../../../api/getImportHistory";

interface ImportHistoryProps {
  refreshTrigger?: number;
  onRefresh?: () => void;
}

export default function ImportHistory({ refreshTrigger, onRefresh }: ImportHistoryProps) {
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingJobs, setDeletingJobs] = useState<Set<string>>(new Set());
  const [reImportDialog, setReImportDialog] = useState<{ open: boolean; job: ImportJob | null }>({ open: false, job: null });

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getImportHistory();
      setJobs(response.jobs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load import history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [refreshTrigger]);

  const handleDeleteJob = async (jobId: string) => {
    try {
      setDeletingJobs(prev => new Set(prev).add(jobId));
      await deleteImportJob(jobId);
      setJobs(prev => prev.filter(job => job.job_id !== jobId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete job");
    } finally {
      setDeletingJobs(prev => {
        const newSet = new Set(prev);
        newSet.delete(jobId);
        return newSet;
      });
    }
  };

  const handleReImport = (job: ImportJob) => {
    setReImportDialog({ open: true, job });
  };

  const confirmReImport = () => {
    // For now, just close the dialog and show a message
    // In the future, this could trigger a re-import API call
    setReImportDialog({ open: false, job: null });
    // You could scroll to the upload section or show a toast
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <TbCheck className="h-4 w-4 text-green-500" />;
      case "failed":
        return <TbAlertCircle className="h-4 w-4 text-red-500" />;
      case "processing":
        return <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />;
      default:
        return <TbClock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-500">Completed</Badge>;
      case "failed":
        return <Badge className="bg-red-500">Failed</Badge>;
      case "processing":
        return <Badge className="bg-blue-500">Processing</Badge>;
      default:
        return <Badge className="bg-gray-400">Pending</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "N/A";
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  if (loading && jobs.length === 0) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <span className="ml-2">Loading import history...</span>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Import History</h3>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              fetchHistory();
              onRefresh?.();
            }}
            disabled={loading}
          >
            <TbRefresh className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <TbAlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {jobs.length === 0 && !loading ? (
          <div className="text-center py-8 text-muted-foreground">
            <TbPackageImport className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No import jobs found</p>
            <p className="text-sm">Upload some files to see your import history here</p>
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map((job) => (
              <Card key={job.job_id} className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(job.status)}
                      <div>
                        <p className="font-medium">{job.collection_name || `Import Job ${job.job_id.slice(-8)}`}</p>
                        <p className="text-sm text-muted-foreground">
                          Job ID: {job.job_id} • {formatDate(job.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusBadge(job.status)}
                      {job.status === "completed" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleReImport(job)}
                          className="text-blue-500 hover:text-blue-700 hover:bg-blue-50"
                          title="Re-import files"
                        >
                          <TbRotate className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteJob(job.job_id)}
                        disabled={deletingJobs.has(job.job_id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        {deletingJobs.has(job.job_id) ? (
                          <div className="h-4 w-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <TbTrash className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {job.status === "processing" && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Progress</span>
                        <span>{job.progress}%</span>
                      </div>
                      <Progress value={job.progress} className="w-full" />
                    </div>
                  )}

                  {job.file_count && (
                    <p className="text-sm text-muted-foreground">
                      {job.file_count} files • {formatFileSize(job.total_size)}
                    </p>
                  )}

                  {job.message && (
                    <p className="text-sm text-muted-foreground">{job.message}</p>
                  )}

                  {job.error && (
                    <Alert variant="destructive">
                      <TbAlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-sm">
                        {job.error}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Re-import Dialog */}
      <Dialog open={reImportDialog.open} onOpenChange={(open) => setReImportDialog({ open, job: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Re-import Files</DialogTitle>
            <DialogDescription>
              To re-import files from job &ldquo;{reImportDialog.job?.collection_name || reImportDialog.job?.job_id}&rdquo;,
              you&apos;ll need to upload the files again. The system doesn&apos;t store original files for security reasons.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              You can drag and drop the same files into the upload area above to recreate this collection.
              Consider using the same collection name to avoid duplicates.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReImportDialog({ open: false, job: null })}>
              Cancel
            </Button>
            <Button onClick={confirmReImport}>
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
