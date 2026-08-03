"use client";

import React, { useEffect, useState, useRef } from "react";
import { FaCircle, FaFileAlt } from "react-icons/fa";
import { IoArrowUpCircleSharp, IoClose, IoAttach } from "react-icons/io5";
import { RiFlowChart } from "react-icons/ri";
import { FaTrash } from "react-icons/fa";
import CollectionSelection from "./components/CollectionSelection";
import { Button } from "@/components/ui/button";
import { TbSettings } from "react-icons/tb";

interface QueryInputProps {
  handleSendQuery: (query: string, route?: string, mimick?: boolean, files?: File[]) => void;
  query_length: number;
  currentStatus: string;
  addDisplacement: (value: number) => void;
  addDistortion: (value: number) => void;
  selectSettings: () => void;
}

const QueryInput: React.FC<QueryInputProps> = ({
  handleSendQuery,
  query_length,
  currentStatus,
  addDisplacement,
  addDistortion,
  selectSettings,
}) => {
  const [query, setQuery] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [route, setRoute] = useState<string>("");
  const [mimick, setMimick] = useState<boolean>(false);
  const [showRoute, setShowRoute] = useState<boolean>(false);

  const triggerQuery = (_query: string) => {
    if ((_query.trim() === "" && attachedFiles.length === 0) || currentStatus !== "") return;
    handleSendQuery(_query, route, mimick, attachedFiles.length > 0 ? attachedFiles : undefined);
    setQuery("");
    setAttachedFiles([]);
  };

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;
    const fileArray = Array.from(files);
    const validFiles = fileArray.filter((file) => {
      const ext = file.name.split(".").pop()?.toLowerCase();
      return ["pdf", "docx", "txt", "csv", "json", "md"].includes(ext || "");
    });
    setAttachedFiles((prev) => [...prev, ...validFiles]);
  };

  const removeFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  useEffect(() => {
    addDisplacement(0.035);
    addDistortion(0.02);
  }, [query]);

  return (
    <div
      className={`fixed bottom-8 gap-1 flex items-center justify-center flex-col transition-all duration-300 "md:w-[60vw] lg:w-[40vw] w-full p-2 md:p-0 lg:p-0" `}
    >
      <div className="w-full flex justify-between items-center gap-2 mb-2">
        {currentStatus != "" ? (
          <div className="flex gap-2 items-center">
            <FaCircle className="text-lg pulsing" />
            <p className="text-sm shine">{currentStatus}</p>
          </div>
        ) : (
          <div></div>
        )}
      </div>
      {showRoute && (
        <div className="w-full flex gap-2 bg-background_alt rounded-xl p-2 fade-in justify-between">
          <input
            className="flex-grow p-2 bg-transparent outline-none text-xs resize-none"
            value={route}
            placeholder="Enter a route: e.g. search/query/text_response"
            onChange={(e) => setRoute(e.target.value)}
          />
          <div className="flex gap-2">
            {mimick ? (
              <button
                className="btn text-accent"
                onClick={() => setMimick(false)}
              >
                <p className="text-xs">Disable Mimicking</p>
              </button>
            ) : (
              <button
                className="btn text-secondary"
                onClick={() => setMimick(true)}
              >
                <p className="text-xs">Enable Mimicking</p>
              </button>
            )}
            <button
              className="btn-round text-secondary rounded-full"
              onClick={() => setRoute("")}
            >
              <FaTrash size={12} />
            </button>
            <button
              className="btn-round text-secondary rounded-full"
              onClick={() => setShowRoute(false)}
            >
              <IoClose size={12} />
            </button>
          </div>
        </div>
      )}
      <div
        className={`w-full flex gap-2 rounded-xl text-primary placeholder:text-secondary`}
      >
        <div
          className={`flex w-full bg-background_alt border ${isDragging ? "border-accent border-2" : "border-foreground_alt"} p-2 rounded-xl items-center flex-col transition-all`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {attachedFiles.length > 0 && (
            <div className="w-full flex flex-wrap gap-2 p-2 border-b border-foreground_alt mb-2">
              {attachedFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 bg-foreground_alt px-3 py-1 rounded-lg text-xs"
                >
                  <FaFileAlt className="text-accent" />
                  <span className="max-w-[150px] truncate">{file.name}</span>
                  <button
                    onClick={() => removeFile(index)}
                    className="hover:text-error transition-colors"
                  >
                    <IoClose size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <textarea
            placeholder={
              query_length != 0
                ? "Ask a follow up question..."
                : "What will you ask today?"
            }
            className={`w-full p-2 bg-transparent placeholder:text-secondary outline-none text-sm leading-tight min-h-[5vh] max-h-[10vh] rounded-xl flex items-center justify-center"
            }`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                triggerQuery(query);
              }
            }}
            style={{
              paddingTop: query_length === 0 ? "8px" : "6px",
              display: "flex",
              alignItems: "center",
              resize: "none",
            }}
          />
          <div className="flex justify-end gap-1 w-full">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.txt,.csv,.json,.md"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files)}
            />
            <Button
              variant="ghost"
              size={"icon"}
              className={attachedFiles.length > 0 ? "text-accent" : "text-secondary"}
              onClick={() => fileInputRef.current?.click()}
              title="Attach files"
            >
              <IoAttach size={16} />
            </Button>
            {process.env.NODE_ENV === "development" && (
              <Button
                variant="ghost"
                size={"icon"}
                className={`${
                  showRoute && !route
                    ? "text-primary"
                    : route
                      ? "text-accent"
                      : "text-secondary"
                }`}
                onClick={() => setShowRoute(!showRoute)}
              >
                <RiFlowChart size={16} />
              </Button>
            )}
            {query_length > 0 && (
              <Button
                variant="ghost"
                size={"icon"}
                onClick={() => selectSettings()}
              >
                <TbSettings size={16} />
              </Button>
            )}
            <CollectionSelection />
            <Button
              variant="ghost"
              size={"icon"}
              onClick={() => triggerQuery(query)}
            >
              <IoArrowUpCircleSharp size={16} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QueryInput;
