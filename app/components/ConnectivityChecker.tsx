"use client";

import { useEffect, useState } from "react";
import { host } from "./host";

interface ConnectivityStatus {
  backend: boolean;
  database: boolean;
  loading: boolean;
}

export default function ConnectivityChecker() {
  const [status, setStatus] = useState<ConnectivityStatus>({
    backend: false,
    database: false,
    loading: true,
  });

  useEffect(() => {
    const checkConnectivity = async () => {
      console.log("🔍 Checking frontend-backend connectivity...");
      
      try {
        // Check backend health endpoint
        const healthResponse = await fetch(`${host}/api/health`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        if (healthResponse.ok) {
          console.log("✅ Backend connection successful!");
          setStatus(prev => ({ ...prev, backend: true }));
        } else {
          console.error(`❌ Backend connection failed: ${healthResponse.status} ${healthResponse.statusText}`);
          setStatus(prev => ({ ...prev, backend: false }));
        }
      } catch (error) {
        console.error("❌ Backend connection failed:", error);
        setStatus(prev => ({ ...prev, backend: false }));
      }

      try {
        // Check database connectivity through backend
        const dbResponse = await fetch(`${host}/db/status`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        if (dbResponse.ok) {
          const dbData = await dbResponse.json();
          if (dbData.connected) {
            console.log("✅ Database connection successful!");
            console.log(`📊 Database info: ${dbData.info || "Connected to Weaviate"}`);
            setStatus(prev => ({ ...prev, database: true }));
          } else {
            console.warn("⚠️  Database not connected:", dbData.error || "Unknown error");
            setStatus(prev => ({ ...prev, database: false }));
          }
        } else {
          console.error(`❌ Database check failed: ${dbResponse.status} ${dbResponse.statusText}`);
          setStatus(prev => ({ ...prev, database: false }));
        }
      } catch (error) {
        console.error("❌ Database check failed:", error);
        setStatus(prev => ({ ...prev, database: false }));
      }

      setStatus(prev => ({ ...prev, loading: false }));
      
      // Log overall status
      if (status.backend && status.database) {
        console.log("🎉 All systems connected successfully!");
      } else {
        console.warn("⚠️  Some systems are not connected:");
        if (!status.backend) console.warn("  - Backend API");
        if (!status.database) console.warn("  - Database");
      }
    };

    checkConnectivity();
  }, []);

  // Don't render anything visible, just handle logging
  return null;
}
