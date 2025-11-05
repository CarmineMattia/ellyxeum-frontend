"use client";

import { host } from "../components/host";

const STORAGE_KEY = "ellyxeum_import_jobs";

// Helper function to get stored job metadata
const getStoredJobMetadata = (jobId: string) => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const jobs = JSON.parse(stored);
      return jobs[jobId] || {};
    }
  } catch (error) {
    console.error("Error reading job metadata:", error);
  }
  return {};
};

// Helper function to store job metadata
export const storeJobMetadata = (jobId: string, metadata: any) => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const jobs = stored ? JSON.parse(stored) : {};
    jobs[jobId] = { ...jobs[jobId], ...metadata };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
  } catch (error) {
    console.error("Error storing job metadata:", error);
  }
};

export interface ImportJob {
  job_id: string;
  id?: string; // Backend returns 'id' in history, 'job_id' in status
  status: "pending" | "processing" | "completed" | "failed";
  progress: number;
  message?: string;
  error?: string;
  error_message?: string; // Backend returns 'error_message'
  created_at: string;
  updated_at: string;
  collection_name?: string;
  file_count?: number;
  files_count?: number; // Backend returns 'files_count' in history
  processed_count?: number; // Backend returns 'processed_count'
  total_size?: number;
  files_processed?: number; // Backend returns in status
  total_files?: number; // Backend returns in status
}

export interface ImportHistoryResponse {
  jobs: ImportJob[];
  total: number;
  page: number;
  page_size: number;
}

export async function getImportHistory(
  page: number = 1,
  pageSize: number = 20
): Promise<ImportHistoryResponse> {
  try {
    const response = await fetch(`${host}/import/history?page=${page}&page_size=${pageSize}`);

    if (!response.ok) {
      throw new Error(`Get Import History error! status: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    // Normalize backend response to match frontend interface
    const normalizedJobs = data.jobs.map((job: any) => {
      const jobId = job.id || job.job_id;
      const storedMetadata = getStoredJobMetadata(jobId);

      return {
        ...job,
        job_id: jobId,
        file_count: job.files_count || job.file_count,
        error: job.error_message || job.error,
        collection_name: storedMetadata.collection_name, // Include stored collection name
      };
    });

    return {
      ...data,
      jobs: normalizedJobs
    };
  } catch (error) {
    console.error("Error fetching import history:", error);
    throw error;
  }
}

export async function deleteImportJob(jobId: string): Promise<void> {
  try {
    const response = await fetch(`${host}/import/job/${jobId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error(`Delete Import Job error! status: ${response.status} ${response.statusText}`);
    }
  } catch (error) {
    console.error("Error deleting import job:", error);
    throw error;
  }
}
