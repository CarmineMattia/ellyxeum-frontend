"use client";

import { createContext, useEffect, useState } from "react";
import { Message, ImportProgressPayload } from "@/app/types/chat";
import { getWebsocketHost, getBaseHost } from "../host";
import { useContext, useRef } from "react";
import { ConversationContext } from "./ConversationContext";
import { ToastContext } from "./ToastContext";

export const SocketContext = createContext<{
  socketOnline: boolean;
  sendQuery: (
    user_id: string,
    query: string,
    conversation_id: string,
    query_id: string,
    route?: string,
    mimick?: boolean,
    files?: File[]
  ) => Promise<boolean>;
  onImportProgress?: (payload: ImportProgressPayload) => void;
}>({
  socketOnline: false,
  sendQuery: async () => false,
});

export const SocketProvider = ({
  children,
  onImportProgress
}: {
  children: React.ReactNode;
  onImportProgress?: (payload: ImportProgressPayload) => void;
}) => {
  const {
    setConversationStatus,
    setAllConversationStatuses,
    handleAllConversationsError,
    getAllEnabledCollections,
    handleWebsocketMessage,
  } = useContext(ConversationContext);

  const { showErrorToast, showSuccessToast } = useContext(ToastContext);

  const [socketOnline, setSocketOnline] = useState(false);
  const [socket, setSocket] = useState<WebSocket>();
  const [reconnect, setReconnect] = useState(false);
  const initialRef = useRef(false);

  useEffect(() => {
    setReconnect(true);
  }, []);

  useEffect(() => {
    if (!initialRef.current) {
      return;
    }

    const interval = setInterval(() => {
      if (!socketOnline || socket?.readyState === WebSocket.CLOSED || !socket) {
        console.log("Elysia not online, trying to reconnect...");
        initialRef.current = false;
        setReconnect((prev) => !prev);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [socketOnline, socket]);

  useEffect(() => {
    if (initialRef.current) {
      return;
    }

    initialRef.current = true;

    const socketHost = getWebsocketHost() + "query";
    const localSocket = new WebSocket(socketHost);

    localSocket.onopen = () => {
      setSocketOnline(true);
      showSuccessToast("Connected to Elysia");
      if (process.env.NODE_ENV === "development") {
        console.log("Socket opened");
      }
    };

    localSocket.onmessage = (event) => {
      try {
        const message: Message = JSON.parse(event.data);

        // Handle import progress messages
        if (message.type === "import_progress" && onImportProgress) {
          onImportProgress(message.payload as ImportProgressPayload);
          return;
        }

        handleWebsocketMessage(message);
      } catch (error) {
        if (process.env.NODE_ENV === "development") {
          console.error(error);
        }
      }
    };

    localSocket.onerror = (error) => {
      if (process.env.NODE_ENV === "development") {
        console.log(error);
      }
      setSocketOnline(false);
      setSocket(undefined);
      setAllConversationStatuses("");
      handleAllConversationsError();
      showErrorToast("Connection to Elysia lost");
    };

    localSocket.onclose = () => {
      setSocketOnline(false);
      setAllConversationStatuses("");
      setSocket(undefined);
      handleAllConversationsError();
      showErrorToast("Connection to Elysia lost");
      if (process.env.NODE_ENV === "development") {
        console.log("Socket closed");
      }
    };

    setSocket(localSocket);
  }, [reconnect]);

  const sendQuery = async (
    user_id: string,
    query: string,
    conversation_id: string,
    query_id: string,
    route: string = "",
    mimick: boolean = false,
    files?: File[]
  ) => {
    setConversationStatus("Thinking...", conversation_id);
    const enabled_collections = getAllEnabledCollections();

    let fileMetadata: any[] = [];

    // If files are attached, upload them first via HTTP
    if (files && files.length > 0) {
      setConversationStatus("Uploading files...", conversation_id);

      try {
        const formData = new FormData();
        files.forEach((file) => {
          formData.append("files", file);
        });
        formData.append("user_id", user_id);

        const baseHost = getBaseHost();
        const response = await fetch(`${baseHost}import/chat-upload`, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error("File upload failed");
        }

        const result = await response.json();
        fileMetadata = result.files || [];

        if (process.env.NODE_ENV === "development") {
          console.log("Files uploaded:", fileMetadata);
        }
      } catch (error) {
        console.error("Error uploading files:", error);
        showErrorToast("Failed to upload files");
        setConversationStatus("", conversation_id);
        return Promise.resolve(false);
      }
    }

    if (process.env.NODE_ENV === "development") {
      console.log(
        `Sending query with enabled collections: ${enabled_collections} to conversation ${conversation_id}`
      );
    }

    socket?.send(
      JSON.stringify({
        user_id,
        query,
        query_id,
        conversation_id,
        collection_names: enabled_collections,
        route,
        mimick,
        attached_files: fileMetadata.length > 0 ? fileMetadata : undefined,
      })
    );

    return Promise.resolve(true);
  };

  return (
    <SocketContext.Provider value={{ socketOnline, sendQuery, onImportProgress }}>
      {children}
    </SocketContext.Provider>
  );
};
