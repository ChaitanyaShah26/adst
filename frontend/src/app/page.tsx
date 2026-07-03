"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, AlertCircle, Database } from "lucide-react";
import { uploadFile, startAnalysis } from "@/lib/api";

const SAMPLES = [
  {
    name: "heart_disease_risk.csv",
    rows: 12500,
    columns: 14,
    target: "risk_level",
    type: "classification" as const,
    content:
      "age,sex,chol,thalach,oldpeak,risk_level\n57,1,234,150,2.3,1\n64,0,280,120,1.5,0\n43,1,190,165,0.0,1\n52,1,240,140,1.2,0",
  },
  {
    name: "boston_housing_pricing.csv",
    rows: 506,
    columns: 12,
    target: "median_price",
    type: "regression" as const,
    content:
      "crime_rate,rooms,age,tax,ptratio,median_price\n0.006,6.57,65.2,296,15.3,24.0\n0.027,6.42,78.9,242,17.8,21.6\n0.032,7.18,61.1,242,17.8,34.7",
  },
  {
    name: "ecom_customer_segments.json",
    rows: 840,
    columns: 8,
    target: "cluster_id",
    type: "clustering" as const,
    content: JSON.stringify([
      { spend_score: 80, purchase_freq: 5.4, recency_days: 12, cluster_id: 1 },
      { spend_score: 20, purchase_freq: 1.2, recency_days: 120, cluster_id: 0 },
    ]),
  },
];

type State = "idle" | "uploading" | "analyzing" | "error";

export default function IngestionPage() {
  const router = useRouter();
  const [state, setState] = useState<State>("idle");
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function processFile(file: File) {
    if (!file.name.endsWith(".csv") && !file.name.endsWith(".json")) {
      setError("Only .csv or .json tabular files are supported.");
      setState("error");
      return;
    }
    setState("uploading");
    setError("");
    try {
      const { dataset_id } = await uploadFile(file);
      setState("analyzing");
      const { workflow_id } = await startAnalysis(dataset_id);
      router.push(`/workspace/${dataset_id}?workflow_id=${workflow_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
      setState("error");
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) processFile(e.dataTransfer.files[0]);
  }

  function handleSampleLaunch(sample: (typeof SAMPLES)[number]) {
    const blob = new Blob([sample.content], {
      type: sample.name.endsWith(".json") ? "application/json" : "text/csv",
    });
    processFile(new File([blob], sample.name, { type: blob.type }));
  }

  return (
    <main className="relative min-h-screen dot-grid-bg flex flex-col items-center justify-center p-6 overflow-hidden select-none">
      {/* Ambient glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-600/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/3 w-[300px] h-[300px] bg-emerald-600/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Header */}
      <div className="max-w-2xl text-center mb-10 z-10">
        <motion.h1
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-3xl md:text-5xl font-semibold tracking-tight uppercase gradient-text"
        >
          Autonomous Data Science Team
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-4 text-zinc-600 text-sm md:text-base leading-relaxed max-w-xl mx-auto"
        >
          Deploy a coordinated team of specialized agents to analyze
          tabular data, execute automated ML modeling, and construct
          production-ready reporting briefs.
        </motion.p>
      </div>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="w-full max-w-xl bg-white border border-zinc-200 rounded-xl p-8 shadow-sm z-10 animate-pulse-glow"
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.json"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && processFile(e.target.files[0])}
        />

        <AnimatePresence mode="wait">
          {state === "idle" && (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center"
            >
              <div
                onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
                onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                className={`w-full py-12 px-4 rounded-lg border border-dashed flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
                  dragActive
                    ? "border-indigo-400 bg-indigo-50/50 scale-[1.02]"
                    : "border-zinc-200 bg-zinc-50/50 hover:border-indigo-300 hover:bg-indigo-50/30 hover:scale-[1.01]"
                }`}
              >
                <div className="w-12 h-12 rounded-full border border-zinc-200 bg-zinc-100 flex items-center justify-center mb-4 text-zinc-500 shadow-sm transition-transform group-hover:scale-110 group-hover:text-indigo-500">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-zinc-700">
                  Drag and drop your dataset here, or{" "}
                  <span className="text-zinc-900 underline decoration-zinc-300 hover:decoration-zinc-600">
                    browse
                  </span>
                </p>
                <p className="text-xs text-zinc-400 font-mono mt-2">
                  Supports .csv and .json
                </p>
              </div>

              {/* Divider */}
              <div className="w-full flex items-center gap-3 my-6">
                <div className="h-[1px] flex-1 bg-zinc-100" />
                <span className="text-[10px] font-mono tracking-widest text-zinc-400 uppercase">
                  Or quick launch sample
                </span>
                <div className="h-[1px] flex-1 bg-zinc-100" />
              </div>

              {/* Sample cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                {SAMPLES.map((s) => (
                  <button
                    key={s.name}
                    onClick={() => handleSampleLaunch(s)}
                    className="card-interactive flex flex-col items-start p-3 bg-white border border-zinc-200 rounded-lg text-left shadow-sm"
                  >
                    <span className="text-xs font-semibold text-zinc-800 truncate w-full group-hover:text-zinc-950">
                      {s.name}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400 mt-1 uppercase">
                      {s.type}
                    </span>
                    <span className="text-[9px] font-mono text-zinc-500 mt-2 flex items-center gap-1">
                      <Database className="w-3 h-3" />
                      {s.rows.toLocaleString()} rows
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {(state === "uploading" || state === "analyzing") && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center py-10"
            >
              <div className="relative w-14 h-14 mb-6">
                <div className="absolute inset-0 border-2 border-indigo-100 rounded-full" />
                <div className="absolute inset-0 border-2 border-t-indigo-600 rounded-full animate-spin" />
                <div className="absolute inset-2 border-2 border-b-transparent border-l-transparent rounded-full animate-spin" style={{ animationDuration: "0.8s" }} />
              </div>
              <h3 className="text-sm font-semibold text-zinc-800 font-mono">
                {state === "uploading"
                  ? "INGESTING_DATASET_STREAM..."
                  : "DEPLOYING_AGENT_CREWS..."}
              </h3>
              <p className="text-xs text-zinc-500 text-center max-w-sm mt-3 leading-relaxed">
                {state === "uploading"
                  ? "Streaming database packets, analyzing feature column definitions, and establishing data structures..."
                  : "Initializing Chief Data Officer, provisioning profiling threads, and loading optimization hyperparameters..."}
              </p>
              <div className="mt-6 w-full p-4 bg-zinc-50 border border-zinc-100 rounded-lg font-mono text-[9px] text-zinc-600 shadow-sm">
                <div className="flex items-center justify-between text-zinc-400">
                  <span>SYSTEM_INIT_OK</span>
                  <span>100%</span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-zinc-700 animate-pulse">
                    CONNECTING TO ADST COORDINATION ENGINE
                  </span>
                  <span className="text-zinc-400">RUNNING</span>
                </div>
              </div>
            </motion.div>
          )}

          {state === "error" && (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center py-6 text-center"
            >
              <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600 mb-4 shadow-sm">
                <AlertCircle className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-zinc-800">
                Ingestion Pipeline Interrupted
              </h3>
              <p className="text-xs text-zinc-500 mt-2 max-w-sm">
                {error || "The uploaded dataset could not be parsed correctly."}
              </p>
              <button
                onClick={() => setState("idle")}
                className="mt-6 px-4 py-2 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold rounded-lg transition-colors text-zinc-700 shadow-sm"
              >
                Reset Ingestion Pipeline
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

    </main>
  );
}
