"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ImportProgressPayload } from "@/app/types/chat";
import { SocketContext } from "./SocketContext";

interface ImportProgressContextType {
  currentJobProgress: ImportProgressPayload | null;
  subscribeToJob: (jobId: string, callback: (progress: ImportProgressPayload) => void) => () => void;
}

const ImportProgressContext = createContext<ImportProgressContextType>({
  currentJobProgress: null,
  subscribeToJob: () => () => {},
});

export const useImportProgress = () => {
  const context = useContext(ImportProgressContext);
  if (!context) {
    throw new Error("useImportProgress must be used within an ImportProgressProvider");
  }
  return context;
};

export const ImportProgressProvider = ({ children }: { children: React.ReactNode }) => {
  const { onImportProgress } = useContext(SocketContext);
  const [subscribers, setSubscribers] = useState<Map<string, (progress: ImportProgressPayload) => void>>(new Map());

  const subscribeToJob = useCallback((jobId: string, callback: (progress: ImportProgressPayload) => void) => {
    setSubscribers(prev => new Map(prev.set(jobId, callback)));

    // Return unsubscribe function
    return () => {
      setSubscribers(prev => {
        const newMap = new Map(prev);
        newMap.delete(jobId);
        return newMap;
      });
    };
  }, []);

  const handleImportProgress = useCallback((payload: ImportProgressPayload) => {
    const callback = subscribers.get(payload.job_id);
    if (callback) {
      callback(payload);
    }
  }, [subscribers]);

  // Set up the WebSocket listener
  useEffect(() => {
    if (onImportProgress) {
      // We can't directly set onImportProgress here since it's a prop
      // Instead, we'll need to modify the SocketProvider to accept this
      // For now, let's create a way to register the callback
    }
  }, [onImportProgress]);

  // For now, expose the handleImportProgress function that can be called from SocketContext
  useEffect(() => {
    // This is a bit of a hack - we'll need to find a better way
    // to connect the WebSocket messages to this context
    if (typeof window !== 'undefined') {
      (window as Record<string, unknown>).__importProgressHandler = handleImportProgress;
    }
  }, [handleImportProgress]);

  return (
    <ImportProgressContext.Provider value={{
      currentJobProgress: null, // We'll update this later
      subscribeToJob
    }}>
      {children}
    </ImportProgressContext.Provider>
  );
};
