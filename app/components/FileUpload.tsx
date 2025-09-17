"use client";

import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TbPackageImport, TbX, TbCheck, TbAlertCircle } from "react-icons/tb";
import { host } from "./host";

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

    try {
      console.log("🚀 Starting file upload...");
      
      const response = await fetch(`${host}/import/upload`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      console.log("✅ Upload successful:", result);
      
      setUploadJobId(result.job_id);
      onUploadComplete?.(result.job_id);

      // Update file statuses
      setFiles((prev) =>
        prev.map((f) => ({ ...f, status: "success" as const, progress: 100 }))
      );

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
        <Alert>
          <TbCheck className="h-4 w-4" />
          <AlertDescription>
            Upload completed! Job ID: {uploadJobId}. Files are being processed in the background.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
