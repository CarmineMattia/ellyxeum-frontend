"use client";

import React, { useCallback, useState, useRef, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TbPackageImport, TbX, TbCheck, TbAlertCircle } from "react-icons/tb";
import { host } from "./host";
import { storeJobMetadata } from "../api/getImportHistory";

interface FileUploadProps {
  onUploadComplete?: (jobId: string) => void;
  onUploadError?: (error: string) => void;
}

interface UploadFile {
  file: File;
  id: string;
  status: "pending" | "uploading" | "success" | "error";
  progress: number;
  error?: string;
}

interface JobStatus {
  job_id: string;
  status: "pending" | "processing" | "completed" | "failed";
  progress: number;
  message?: string;
  error?: string;
  created_at: string;
  updated_at: string;
  collection_name?: string; // Store locally
}

const ACCEPTED_FILE_TYPES = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "text/plain": [".txt"],
  "text/csv": [".csv"],
  "application/json": [".json"],
  "text/markdown": [".md"],
};

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const MAX_FILES = 50;

export default function FileUpload({ onUploadComplete, onUploadError }: FileUploadProps) {
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadJobId, setUploadJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<JobStatus | null>(null);
  const [vectorizer, setVectorizer] = useState<string>("");
  const [collectionName, setCollectionName] = useState<string>("");
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const pollJobStatus = async (jobId: string) => {
    try {
      const response = await fetch(`${host}/import/status/${jobId}`);
      if (!response.ok) {
        throw new Error(`Status check failed: ${response.statusText}`);
      }

      const backendStatus = await response.json();

      // Convert backend progress (0-1) to percentage (0-100)
      const progressPercent = Math.round((backendStatus.progress || 0) * 100);

      // Merge with local job status (preserving collection_name)
      const updatedStatus: JobStatus = {
        ...backendStatus,
        progress: progressPercent,
        collection_name: jobStatus?.collection_name, // Preserve local collection name
      };

      setJobStatus(updatedStatus);
      console.log("📊 Job status updated:", updatedStatus);

      // Stop polling if job is complete or failed
      if (updatedStatus.status === "completed" || updatedStatus.status === "failed") {
        stopPolling();
        if (updatedStatus.status === "completed") {
          onUploadComplete?.(jobId);
        } else if (updatedStatus.status === "failed") {
          onUploadError?.(updatedStatus.error || "Job processing failed");
        }
      }
    } catch (error) {
      console.error("❌ Job status polling failed:", error);
      stopPolling();
      onUploadError?.(error instanceof Error ? error.message : "Status check failed");
    }
  };

  const startPolling = (jobId: string) => {
    // Poll immediately
    pollJobStatus(jobId);

    // Then poll every 2 seconds
    pollingIntervalRef.current = setInterval(() => {
      pollJobStatus(jobId);
    }, 2000);
  };

  const stopPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  };

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, []);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles: UploadFile[] = acceptedFiles.map((file) => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      status: "pending",
      progress: 0,
    }));

    setFiles((prev) => {
      const updated = [...prev, ...newFiles];
      if (updated.length > MAX_FILES) {
        onUploadError?.(`Maximum ${MAX_FILES} files allowed`);
        return prev;
      }
      return updated;
    });
  }, [onUploadError]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_FILE_TYPES,
    maxSize: MAX_FILE_SIZE,
    multiple: true,
  });

  const removeFile = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const uploadFiles = async () => {
    if (files.length === 0) return;

    setIsUploading(true);
    const formData = new FormData();

    files.forEach((fileObj) => {
      formData.append("files", fileObj.file);
    });

    // Optional vectorizer field (e.g., BYOV, text2vec_openai, text2vec_huggingface, text2vec_cohere, text2vec_jinaai)
    if (vectorizer && vectorizer !== "default") {
      formData.append("vectorizer", vectorizer);
    }
    if (collectionName.trim()) {
      formData.append("collection_name", collectionName.trim());
    }

    console.log("🚀 Starting file upload with data:", {
      filesCount: files.length,
      vectorizer: vectorizer || "default",
      collectionName: collectionName.trim() || "auto-generated"
    });

    try {
      const response = await fetch(`${host}/import/upload`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Upload failed:", response.status, response.statusText, errorText);
        throw new Error(`Upload failed: ${response.statusText} - ${errorText}`);
      }

      const result = await response.json();
      console.log("✅ Upload successful:", result);

      setUploadJobId(result.job_id);

      // Update file statuses to show upload complete
      setFiles((prev) =>
        prev.map((f) => ({ ...f, status: "success" as const, progress: 100 }))
      );

      // Store job metadata locally (including collection name)
      const metadata = {
        collection_name: collectionName.trim() || undefined,
        vectorizer: vectorizer || "default",
        uploaded_at: new Date().toISOString(),
        file_count: files.length,
      };
      storeJobMetadata(result.job_id, metadata);

      // Initialize job status with collection name
      setJobStatus({
        job_id: result.job_id,
        status: "processing",
        progress: 0,
        collection_name: collectionName.trim() || undefined,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      // Start polling for job status
      startPolling(result.job_id);

    } catch (error) {
      console.error("❌ Upload failed:", error);
      const errorMessage = error instanceof Error ? error.message : "Upload failed";
      onUploadError?.(errorMessage);

      // Update file statuses
      setFiles((prev) =>
        prev.map((f) => ({ ...f, status: "error" as const, error: errorMessage }))
      );
    } finally {
      setIsUploading(false);
    }
  };

  const getFileIcon = (file: File) => {
    const type = file.type;
    if (type.includes("pdf")) return "📄";
    if (type.includes("word")) return "📝";
    if (type.includes("text")) return "📄";
    if (type.includes("csv")) return "📊";
    if (type.includes("json")) return "🔧";
    if (type.includes("markdown")) return "📝";
    return "📄";
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getStatusIcon = (status: UploadFile["status"]) => {
    switch (status) {
      case "success":
        return <TbCheck className="h-4 w-4 text-green-500" />;
      case "error":
        return <TbAlertCircle className="h-4 w-4 text-red-500" />;
      case "uploading":
        return <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: UploadFile["status"]) => {
    switch (status) {
      case "success":
        return <Badge variant="default" className="bg-green-500">Success</Badge>;
      case "error":
        return <Badge variant="default" className="bg-red-500">Error</Badge>;
      case "uploading":
        return <Badge variant="default" className="bg-blue-500">Uploading...</Badge>;
      default:
        return <Badge variant="default" className="bg-gray-400">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <Card
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragActive
            ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
            : "border-gray-300 hover:border-gray-400"
        }`}
      >
        <input {...getInputProps()} />
        <TbPackageImport className="h-12 w-12 mx-auto mb-4 text-gray-400" />
        <p className="text-lg font-medium mb-2">
          {isDragActive ? "Drop files here..." : "Drag & drop files here"}
        </p>
        <p className="text-sm text-gray-500 mb-4">
          Upload PDF, DOCX, TXT, CSV, JSON, or MD files to import into ellyXeum
        </p>
        <p className="text-xs text-gray-400">
          Max {formatFileSize(MAX_FILE_SIZE)} per file, up to {MAX_FILES} files
        </p>
      </Card>

      {/* File List */}
      {files.length > 0 && (
        <Card className="p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Selected Files ({files.length})</h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFiles([])}
                disabled={isUploading}
              >
                Clear All
              </Button>
            </div>

            {/* Vectorizer Selection */}
            <div className="grid grid-cols-1 gap-2">
              {/* Collection Name */}
              <Label className="text-sm">Collection Name (optional)</Label>
              <input
                type="text"
                className="border rounded px-3 py-2 bg-background text-primary"
                placeholder="Auto-name if left blank"
                value={collectionName}
                onChange={(e) => setCollectionName(e.target.value)}
                disabled={isUploading}
              />

              <Label className="text-sm">Vectorizer (optional)</Label>
              <Select
                value={vectorizer || undefined}
                onValueChange={(val) => setVectorizer(val)}
                disabled={isUploading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Use server default (text2vec-transformers)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Use server default (text2vec-transformers)</SelectItem>
                  <SelectItem value="BYOV">BYOV (no vectorization)</SelectItem>
                  <SelectItem value="text2vec_openai">text2vec_openai</SelectItem>
                  <SelectItem value="text2vec_huggingface">text2vec_huggingface</SelectItem>
                  <SelectItem value="text2vec_cohere">text2vec_cohere</SelectItem>
                  <SelectItem value="text2vec_jinaai">text2vec_jinaai</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-secondary">If unsure, leave default for local transformers. Choose BYOV to upload pre-computed vectors.</p>
            </div>
            
            {files.map((fileObj) => (
              <div key={fileObj.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                <span className="text-2xl">{getFileIcon(fileObj.file)}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium truncate">{fileObj.file.name}</p>
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(fileObj.status)}
                      {getStatusBadge(fileObj.status)}
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(fileObj.file.size)}
                  </p>
                  {fileObj.status === "uploading" && (
                    <Progress value={fileObj.progress} className="mt-2" />
                  )}
                  {fileObj.status === "error" && fileObj.error && (
                    <Alert className="mt-2">
                      <TbAlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-xs">
                        {fileObj.error}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeFile(fileObj.id)}
                  disabled={isUploading}
                >
                  <TbX className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Upload Button */}
      <div className="text-center">
        <Button
          onClick={uploadFiles}
          disabled={files.length === 0 || isUploading}
          className="w-full"
        >
          <TbPackageImport className="h-4 w-4 mr-2" />
          {isUploading ? "Uploading..." : `Import ${files.length} Files`}
        </Button>
      </div>

      {/* Upload Status */}
      {uploadJobId && (
        <Card className="p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Processing Status</h4>
              <Badge className={jobStatus?.status === "completed" ? "bg-green-500" : jobStatus?.status === "failed" ? "bg-red-500" : "bg-blue-500"}>
                {jobStatus?.status || "Processing"}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Job ID: {uploadJobId}</span>
                <span>{jobStatus?.progress || 0}%</span>
              </div>
              <Progress value={jobStatus?.progress || 0} className="w-full" />
            </div>

            {jobStatus?.message && (
              <p className="text-sm text-muted-foreground">{jobStatus.message}</p>
            )}

            {jobStatus?.error && (
              <Alert variant="destructive">
                <TbAlertCircle className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  {jobStatus.error}
                </AlertDescription>
              </Alert>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
