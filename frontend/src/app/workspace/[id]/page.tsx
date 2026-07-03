"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Trophy,
  FileText,
  BarChart3,
  ArrowLeft,
  Target,
  Cpu,
  TrendingUp,
  CheckCircle,
  Terminal,
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  ArcElement,
  RadialLinearScale,
} from "chart.js";
import { Bar, Doughnut, Scatter, Line, Pie } from "react-chartjs-2";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { useWorkspaceStore } from "@/store/workspace";
import {
  fetchWorkflow,
  fetchAgents,
  fetchDashboard,
  fetchModels,
  fetchReports,
  fetchVisualizations,
} from "@/lib/api";
import type { AgentStatusType, TabId } from "@/types";

ChartJS.register(
  CategoryScale, LinearScale, BarElement, Tooltip, Legend,
  PointElement, LineElement, ArcElement, RadialLinearScale
);

const TAB_ITEMS: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  { id: "visuals", label: "Visuals", icon: BarChart3 },
  { id: "reports", label: "Reports", icon: FileText },
];

const SIMULATED_LOGS = [
  { time: "0.5s", text: "[CDO] Chief Data Officer initialized. Scanning incoming dataset stream..." },
  { time: "2.1s", text: "[CDO] Schema parser locked. Feature dimensions detected. Dispatching to Discovery Crew." },
  { time: "4.0s", text: "[Discovery] Dataset Profiler Tool invoked. Analyzing column types, null distributions, and cardinality." },
  { time: "6.5s", text: "[Discovery] Data Quality Auditor running. Scanning for duplicate records, collinearity, and outlier clusters." },
  { time: "9.2s", text: "[Discovery] Target candidate inferred. Feature matrix validated. Handoff to Model Optimization." },
  { time: "11.0s", text: "[ModelOpt] ML Engineer provisioning training pipelines. Loading sklearn estimators." },
  { time: "14.5s", text: "[ModelOpt] Training: Random Forest Classifier — 50 estimators, Gini impurity split." },
  { time: "16.0s", text: "[ModelOpt] Training: Logistic Regression — L-BFGS solver, 500 max iterations." },
  { time: "18.2s", text: "[ModelOpt] Ensemble heuristic applied. Leaderboard assembled." },
  { time: "20.0s", text: "[CDO] All agent crews completed. Compiling final production assets to database." },
];

/* ────────────────────────── Page ──────────────────────────────── */

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ workflow_id?: string }>;
}

export default function WorkspacePage({ params, searchParams }: PageProps) {
  const { id: datasetId } = use(params);
  const { workflow_id: workflowId } = use(searchParams);
  const { activeTab, setActiveTab } = useWorkspaceStore();

  /* ── Queries ── */
  const workflow = useQuery({
    queryKey: ["workflow", workflowId],
    queryFn: () => fetchWorkflow(workflowId!),
    refetchInterval: (q) => {
      const s = (q.state.data as Record<string, string>)?.status;
      return s === "completed" || s === "failed" ? false : 1500;
    },
    enabled: !!workflowId,
  });

  const status = (workflow.data as Record<string, string>)?.status;
  const isDone = status === "completed";

  const agents = useQuery({
    queryKey: ["agents", workflowId],
    queryFn: () => fetchAgents(workflowId!),
    enabled: !!workflowId && !isDone,
    refetchInterval: 1500,
  });

  const dashboard = useQuery({
    queryKey: ["dashboard", datasetId],
    queryFn: () => fetchDashboard(datasetId),
    enabled: isDone,
  });

  const models = useQuery({
    queryKey: ["models", datasetId],
    queryFn: () => fetchModels(datasetId),
    enabled: isDone,
  });

  const reports = useQuery({
    queryKey: ["reports", datasetId],
    queryFn: () => fetchReports(datasetId),
    enabled: isDone,
  });

  const visuals = useQuery({
    queryKey: ["visualizations", datasetId],
    queryFn: () => fetchVisualizations(datasetId),
    enabled: isDone,
  });

  /* ── Agent status helper ── */
  function agentStatus(name: string): AgentStatusType {
    const d = agents.data as { agents?: { name: string; status: AgentStatusType }[] } | undefined;
    const list = d?.agents;
    if (!list) return "pending";
    return list.find((a) => a.name.includes(name))?.status ?? "pending";
  }

  const cdoStatus: AgentStatusType = isDone ? "completed" : agentStatus("Chief");
  const discoverySt: AgentStatusType = isDone ? "completed" : agentStatus("Discovery");
  const modelingSt: AgentStatusType = isDone ? "completed" : agentStatus("Optimization") || agentStatus("Model");

  return (
    <div className="min-h-screen bg-[#fafafb] flex flex-col">
      {/* Header */}
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="p-1.5 rounded-md hover:bg-zinc-100 transition-all duration-200 text-zinc-400 hover:text-zinc-700 hover:scale-110">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="w-px h-5 bg-zinc-200" />
            <span className="text-xs font-semibold text-zinc-800">ADST Workspace</span>
            <span className="text-[9px] font-mono text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded transition-colors hover:bg-zinc-200">
              RUN:{workflowId?.slice(0, 8)}
            </span>
          </div>

          {isDone && (
            <div className="flex items-center bg-zinc-100 rounded-lg p-0.5 gap-0.5">
              {TAB_ITEMS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-3 py-1.5 rounded-md text-[11px] font-medium flex items-center gap-1.5 transition-all duration-200 ${
                      active ? "text-zinc-900" : "text-zinc-500 hover:text-zinc-700 hover:bg-white/50"
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="activeTabSegment"
                        className="absolute inset-0 bg-white border border-zinc-200 rounded-md shadow-sm"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {!isDone && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 animate-pulse-glow">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-mono text-emerald-700 tracking-wider uppercase">
                Processing
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          {!isDone ? (
            <motion.div
              key="polling"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* SVG Graph */}
              <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                  <Cpu className="w-4 h-4 text-zinc-400" />
                  <h2 className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">
                    Agent Execution Graph
                  </h2>
                </div>
                <AgentGraph cdo={cdoStatus} discovery={discoverySt} modeling={modelingSt} />
              </div>

              {/* Terminal */}
              <div className="lg:col-span-5 bg-white rounded-xl p-5 shadow-sm border border-zinc-200 overflow-hidden">
                <div className="flex items-center gap-2 mb-4">
                  <Terminal className="w-4 h-4 text-zinc-400" />
                  <h2 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
                    System Terminal
                  </h2>
                </div>
                <TerminalLogs />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col gap-6"
            >
              {activeTab === "dashboard" && (
                <DashboardTab data={dashboard.data} reports={reports.data} />
              )}
              {activeTab === "leaderboard" && <LeaderboardTab data={models.data} />}
              {activeTab === "visuals" && <VisualsTab data={visuals.data} />}
              {activeTab === "reports" && <ReportsTab data={reports.data} />}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

/* ────────────────────────── Agent Graph ───────────────────────── */

function AgentGraph({
  cdo,
  discovery,
  modeling,
}: {
  cdo: AgentStatusType;
  discovery: AgentStatusType;
  modeling: AgentStatusType;
}) {
  return (
    <div className="relative w-full h-[340px]">
      <svg className="w-full h-full" viewBox="0 0 500 340">
        <defs>
          <filter id="glow-green">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-amber">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="line-active" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Connection lines */}
        <line x1="250" y1="65" x2="250" y2="135" stroke={cdo === "completed" && discovery !== "pending" ? "url(#line-active)" : "#d4d4d8"} strokeWidth="1.5" strokeDasharray="6,4" className={cdo === "completed" && discovery !== "pending" ? "animate-dash" : ""} />
        <line x1="250" y1="195" x2="250" y2="255" stroke={discovery === "completed" && modeling !== "pending" ? "url(#line-active)" : "#d4d4d8"} strokeWidth="1.5" strokeDasharray="6,4" className={discovery === "completed" && modeling !== "pending" ? "animate-dash" : ""} />

        {/* CDO Node */}
        <g className="transition-all duration-300">
          <rect x="160" y="25" width="180" height="45" rx="8" fill="white" stroke={nodeBorder(cdo)} strokeWidth="1.5" filter={cdo === "running" ? "url(#glow-amber)" : undefined} />
          <text x="200" y="42" className="text-[9px]" fill="#71717a" fontFamily="var(--font-mono)">
            Chief Data Officer
          </text>
          <text x="200" y="58" className="text-[8px]" fill="#a1a1aa" fontFamily="var(--font-mono)">
            Master Orchestrator
          </text>
          <circle cx="325" cy="47" r="5" fill={nodeDotColor(cdo)} filter={cdo === "completed" ? "url(#glow-green)" : undefined}>
            {cdo === "running" && <animate attributeName="r" values="5;7;5" dur="1.5s" repeatCount="indefinite" />}
          </circle>
          <text x="335" y="51" fontSize="8" fill="#a1a1aa" fontFamily="var(--font-mono)">
            {cdo === "completed" ? "DONE" : cdo === "running" ? "RUN" : "IDLE"}
          </text>
        </g>

        {/* Discovery Node */}
        <g className="transition-all duration-300">
          <rect x="135" y="140" width="230" height="45" rx="8" fill="white" stroke={nodeBorder(discovery)} strokeWidth="1.5" filter={discovery === "running" ? "url(#glow-amber)" : undefined} />
          <text x="175" y="157" className="text-[9px]" fill="#71717a" fontFamily="var(--font-mono)">
            Discovery &amp; Quality Crew
          </text>
          <text x="175" y="173" className="text-[8px]" fill="#a1a1aa" fontFamily="var(--font-mono)">
            Profiling &amp; data validation
          </text>
          <circle cx="340" cy="162" r="5" fill={nodeDotColor(discovery)} filter={discovery === "completed" ? "url(#glow-green)" : undefined}>
            {discovery === "running" && <animate attributeName="r" values="5;7;5" dur="1.5s" repeatCount="indefinite" />}
          </circle>
          <text x="350" y="166" fontSize="8" fill="#a1a1aa" fontFamily="var(--font-mono)">
            {discovery === "completed" ? "DONE" : discovery === "running" ? "RUN" : "IDLE"}
          </text>
        </g>

        {/* Modeling Node */}
        <g className="transition-all duration-300">
          <rect x="135" y="260" width="230" height="45" rx="8" fill="white" stroke={nodeBorder(modeling)} strokeWidth="1.5" filter={modeling === "running" ? "url(#glow-amber)" : undefined} />
          <text x="175" y="277" className="text-[9px]" fill="#71717a" fontFamily="var(--font-mono)">
            Model Optimization Crew
          </text>
          <text x="175" y="293" className="text-[8px]" fill="#a1a1aa" fontFamily="var(--font-mono)">
            AutoML baseline benchmarks
          </text>
          <circle cx="340" cy="282" r="5" fill={nodeDotColor(modeling)} filter={modeling === "completed" ? "url(#glow-green)" : undefined}>
            {modeling === "running" && <animate attributeName="r" values="5;7;5" dur="1.5s" repeatCount="indefinite" />}
          </circle>
          <text x="350" y="286" fontSize="8" fill="#a1a1aa" fontFamily="var(--font-mono)">
            {modeling === "completed" ? "DONE" : modeling === "running" ? "RUN" : "IDLE"}
          </text>
        </g>
      </svg>
    </div>
  );
}

function nodeBorder(s: AgentStatusType) {
  return s === "completed" ? "#10b981" : s === "running" ? "#f59e0b" : "#e4e4e7";
}
function nodeDotColor(s: AgentStatusType) {
  return s === "completed" ? "#10b981" : s === "running" ? "#f59e0b" : "#d4d4d8";
}

/* ────────────────────────── Terminal Logs ─────────────────────── */

function TerminalLogs() {
  const [visible, setVisible] = useState(0);

  useEffect(() => {
    const timers = SIMULATED_LOGS.map((_, i) =>
      setTimeout(() => setVisible(i + 1), (i + 1) * 1200)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="h-[280px] overflow-y-auto font-mono text-[9px] leading-relaxed space-y-0.5 pr-2 bg-zinc-900 rounded-lg p-3 border border-zinc-800">
      {SIMULATED_LOGS.slice(0, visible).map((log, i) => (
        <div key={i} className="flex gap-2 animate-fade-in">
          <span className="text-zinc-600 shrink-0">{log.time}</span>
          <span className={`${
            log.text.includes("[CDO]") ? "text-emerald-400" :
            log.text.includes("[Discovery]") ? "text-amber-400" :
            log.text.includes("[ModelOpt]") ? "text-indigo-400" :
            "text-zinc-300"
          }`}>{log.text}</span>
        </div>
      ))}
      {visible < SIMULATED_LOGS.length && (
        <span className="inline-block w-2 h-3 bg-emerald-400 animate-pulse" />
      )}
    </div>
  );
}

/* ────────────────────────── Dashboard Tab ─────────────────────── */

function DashboardTab({ data, reports }: { data: unknown; reports: unknown }) {
  const d = data as {
    summary?: { rows?: number; columns?: number; target?: string; problem_type?: string };
    charts?: { labels?: string[]; data?: number[] }[];
  } | null;
  const r = reports as { executive_summary?: { content?: string } } | null;
  const chart = d?.charts?.[0];

  const metrics = [
    { icon: Target, label: "Rows", value: d?.summary?.rows?.toLocaleString(), color: "text-blue-600", bg: "bg-blue-50" },
    { icon: TrendingUp, label: "Features", value: d?.summary?.columns?.toString(), color: "text-violet-600", bg: "bg-violet-50" },
    { icon: Cpu, label: "Target", value: d?.summary?.target, color: "text-amber-600", bg: "bg-amber-50" },
    { icon: CheckCircle, label: "Task Type", value: d?.summary?.problem_type, color: "text-emerald-600", bg: "bg-emerald-50" },
  ];

  return (
    <>
      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="card-interactive bg-white border border-zinc-200 rounded-xl p-4 shadow-sm relative group">
              <div className="absolute top-3 right-3">
                <div className={`w-8 h-8 rounded-lg ${m.bg} flex items-center justify-center transition-transform group-hover:scale-110`}>
                  <Icon className={`w-4 h-4 ${m.color}`} />
                </div>
              </div>
              <p className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">{m.label}</p>
              <p className="text-lg font-bold text-zinc-900 mt-1 font-mono">
                {m.value ?? <span className="inline-block w-10 h-3 bg-zinc-100 rounded shimmer" />}
              </p>
            </div>
          );
        })}
      </div>

      {/* Dataset Overview Table */}
      <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-4 bg-indigo-500 rounded-full" />
          <h3 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
            Dataset Overview
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-zinc-100">
                <th className="text-left px-4 py-2.5 text-[9px] font-mono text-zinc-400 uppercase tracking-wider font-normal">Property</th>
                <th className="text-left px-4 py-2.5 text-[9px] font-mono text-zinc-400 uppercase tracking-wider font-normal">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              <tr className="hover:bg-zinc-50/50 transition-colors">
                <td className="px-4 py-2.5 text-zinc-500 font-mono">Total Rows</td>
                <td className="px-4 py-2.5 text-zinc-800 font-semibold font-mono">{d?.summary?.rows?.toLocaleString() ?? "—"}</td>
              </tr>
              <tr className="hover:bg-zinc-50/50 transition-colors">
                <td className="px-4 py-2.5 text-zinc-500 font-mono">Total Features</td>
                <td className="px-4 py-2.5 text-zinc-800 font-semibold font-mono">{d?.summary?.columns ?? "—"}</td>
              </tr>
              <tr className="hover:bg-zinc-50/50 transition-colors">
                <td className="px-4 py-2.5 text-zinc-500 font-mono">Target Variable</td>
                <td className="px-4 py-2.5"><code className="text-[11px] bg-zinc-100 border border-zinc-200 px-1.5 py-0.5 rounded font-mono text-zinc-700">{d?.summary?.target ?? "—"}</code></td>
              </tr>
              <tr className="hover:bg-zinc-50/50 transition-colors">
                <td className="px-4 py-2.5 text-zinc-500 font-mono">ML Task</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-medium ${
                    d?.summary?.problem_type === "classification"
                      ? "bg-blue-50 text-blue-700 border border-blue-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}>
                    {d?.summary?.problem_type ?? "—"}
                  </span>
                </td>
              </tr>
              <tr className="hover:bg-zinc-50/50 transition-colors">
                <td className="px-4 py-2.5 text-zinc-500 font-mono">Estimated Memory</td>
                <td className="px-4 py-2.5 text-zinc-800 font-mono">
                  {d?.summary?.rows && d?.summary?.columns
                    ? `~${(d.summary.rows * d.summary.columns * 8 / 1024 / 1024).toFixed(1)} MB`
                    : "—"}
                </td>
              </tr>
              <tr className="hover:bg-zinc-50/50 transition-colors">
                <td className="px-4 py-2.5 text-zinc-500 font-mono">Rows × Features</td>
                <td className="px-4 py-2.5 text-zinc-800 font-mono font-semibold">
                  {d?.summary?.rows && d?.summary?.columns
                    ? `${d.summary.rows.toLocaleString()} × ${d.summary.columns}`
                    : "—"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-4">
            Model Comparison
          </h3>
          <div className="h-[300px]">
            {chart?.labels ? (
              <Bar
                data={{
                  labels: chart.labels,
                  datasets: [{
                    data: chart.data ?? [],
                    backgroundColor: "rgba(24, 24, 27, 0.85)",
                    hoverBackgroundColor: "rgba(24, 24, 27, 1)",
                    borderRadius: 4,
                    barThickness: 36,
                  }],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { display: false },
                    tooltip: {
                      backgroundColor: "#18181b",
                      titleFont: { family: "var(--font-mono)", size: 11 },
                      bodyFont: { family: "var(--font-mono)", size: 11 },
                      borderColor: "#27272a",
                      borderWidth: 1,
                      padding: 10,
                      displayColors: false,
                    },
                  },
                  scales: {
                    x: { grid: { display: false }, ticks: { color: "#a1a1aa", font: { size: 9, family: "var(--font-mono)" } } },
                    y: { grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 9, family: "var(--font-mono)" } } },
                  },
                }}
              />
            ) : (
              <div className="h-full flex flex-col justify-center gap-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-7 bg-zinc-100 rounded-md shimmer" style={{ width: `${60 + i * 10}%` }} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5 shadow-sm flex flex-col justify-between card-interactive">
          <div>
            <h3 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-4">
              Executive Synthesis
            </h3>
            <div className="text-xs text-zinc-600 leading-relaxed report-content">
              {r?.executive_summary?.content ? (
                <Markdown>{r.executive_summary.content}</Markdown>
              ) : (
                <div className="space-y-2">
                  <div className="h-3 bg-zinc-100 rounded shimmer w-full" />
                  <div className="h-3 bg-zinc-100 rounded shimmer w-5/6" />
                  <div className="h-3 bg-zinc-100 rounded shimmer w-2/3" />
                </div>
              )}
            </div>
          </div>
          <p className="text-[9px] font-mono text-zinc-300 uppercase tracking-widest mt-6 pt-4 border-t border-zinc-100">
            Generated by ADST agents
          </p>
        </div>
      </div>
    </>
  );
}

/* ────────────────────────── Leaderboard Tab ───────────────────── */

function LeaderboardTab({ data }: { data: unknown }) {
  const d = data as { leaderboard?: { rank?: number; model?: string; score?: number }[] } | null;
  const rows = d?.leaderboard ?? [];

  return (
    <div className="bg-white border border-zinc-200 rounded-xl shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-zinc-100 bg-zinc-50/50">
        <h3 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
          Model Rankings
        </h3>
      </div>
      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-zinc-100 text-[10px] font-mono text-zinc-400 uppercase bg-zinc-50/50">
                <th className="text-left px-5 py-3 font-normal">Rank</th>
                <th className="text-left px-5 py-3 font-normal">Model</th>
                <th className="text-right px-5 py-3 font-normal">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {rows.map((row, i) => (
                <tr key={i} className="hover:bg-zinc-50/80 transition-all duration-200 group">
                  <td className="px-5 py-3.5 font-mono font-bold">
                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[9px] ${
                      row.rank === 1 ? "bg-amber-100 text-amber-700" :
                      row.rank === 2 ? "bg-zinc-200 text-zinc-600" :
                      row.rank === 3 ? "bg-orange-100 text-orange-600" :
                      "text-zinc-400"
                    }`}>
                      {row.rank}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-zinc-800 font-medium group-hover:text-zinc-950 transition-colors">{row.model}</td>
                  <td className="px-5 py-3.5 text-right font-mono text-emerald-600 font-semibold">
                    {row.score?.toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="px-5 py-12 text-center text-xs font-mono text-zinc-400">
          No model data available yet.
        </div>
      )}
    </div>
  );
}

/* ────────────────────────── Reports Tab ───────────────────────── */

const mdComponents: Components = {
  h1: ({children}) => <h1 className="text-base font-bold text-zinc-900 mt-6 mb-3 pb-2 border-b border-zinc-100">{children}</h1>,
  h2: ({children}) => <h2 className="text-sm font-bold text-zinc-800 mt-5 mb-2 pb-1.5 border-b border-zinc-50">{children}</h2>,
  h3: ({children}) => <h3 className="text-xs font-semibold text-zinc-700 mt-4 mb-1.5">{children}</h3>,
  p: ({children}) => <p className="text-xs text-zinc-600 leading-relaxed mb-2">{children}</p>,
  ul: ({children}) => <ul className="text-xs text-zinc-600 mb-2 ml-4 space-y-1 list-disc">{children}</ul>,
  ol: ({children}) => <ol className="text-xs text-zinc-600 mb-2 ml-4 space-y-1 list-decimal">{children}</ol>,
  li: ({children}) => <li className="leading-relaxed">{children}</li>,
  strong: ({children}) => <strong className="font-semibold text-zinc-800">{children}</strong>,
  em: ({children}) => <em className="italic text-zinc-600">{children}</em>,
  code: ({children, className}) => {
    const isBlock = className?.includes("language-");
    return isBlock
      ? <code className="block bg-zinc-900 text-zinc-100 rounded-lg p-3 text-[10px] font-mono overflow-x-auto my-3 whitespace-pre-wrap">{children}</code>
      : <code className="bg-zinc-100 border border-zinc-200 px-1 py-0.5 rounded text-[10px] font-mono text-zinc-700">{children}</code>;
  },
  table: ({children}) => (
    <div className="overflow-x-auto my-3 rounded-lg border border-zinc-200">
      <table className="w-full text-[11px] border-collapse">{children}</table>
    </div>
  ),
  thead: ({children}) => <thead className="bg-zinc-50 border-b border-zinc-200">{children}</thead>,
  tbody: ({children}) => <tbody className="divide-y divide-zinc-100">{children}</tbody>,
  tr: ({children}) => <tr className="hover:bg-zinc-50/50 transition-colors">{children}</tr>,
  th: ({children}) => <th className="text-left px-3 py-2 text-[9px] font-mono text-zinc-500 uppercase tracking-wider font-semibold whitespace-nowrap">{children}</th>,
  td: ({children}) => <td className="px-3 py-2 text-zinc-700 font-mono">{children}</td>,
  blockquote: ({children}) => (
    <blockquote className="border-l-3 border-indigo-400 bg-indigo-50/50 rounded-r-lg px-4 py-2.5 my-3 text-xs text-zinc-600 italic">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="border-zinc-100 my-4" />,
  a: ({children, href}) => <a href={href} className="text-indigo-600 hover:text-indigo-800 underline underline-offset-2">{children}</a>,
};

function ReportsTab({ data }: { data: unknown }) {
  const d = data as {
    technical_report?: { content?: string };
    executive_summary?: { content?: string };
  } | null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
      <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm card-interactive max-h-[800px] overflow-y-auto">
        <div className="flex items-center gap-2 mb-5 sticky top-0 bg-white/90 backdrop-blur-sm pb-3 border-b border-zinc-100 z-10">
          <div className="w-1 h-4 bg-indigo-500 rounded-full" />
          <h3 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
            Technical Report
          </h3>
        </div>
        <div className="report-content">
          {d?.technical_report?.content ? (
            <Markdown remarkPlugins={[remarkGfm]} components={mdComponents}>
              {d.technical_report.content}
            </Markdown>
          ) : (
            <div className="space-y-3">
              <div className="h-3 bg-zinc-100 rounded shimmer w-full" />
              <div className="h-3 bg-zinc-100 rounded shimmer w-4/5" />
              <div className="h-3 bg-zinc-100 rounded shimmer w-3/4" />
            </div>
          )}
        </div>
      </div>
      <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm card-interactive max-h-[800px] overflow-y-auto">
        <div className="flex items-center gap-2 mb-5 sticky top-0 bg-white/90 backdrop-blur-sm pb-3 border-b border-zinc-100 z-10">
          <div className="w-1 h-4 bg-emerald-500 rounded-full" />
          <h3 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
            Executive Brief
          </h3>
        </div>
        <div className="report-content">
          {d?.executive_summary?.content ? (
            <Markdown remarkPlugins={[remarkGfm]} components={mdComponents}>
              {d.executive_summary.content}
            </Markdown>
          ) : (
            <div className="space-y-3">
              <div className="h-3 bg-zinc-200 rounded shimmer w-full" />
              <div className="h-3 bg-zinc-200 rounded shimmer w-3/4" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────── Visuals Tab ───────────────────────── */

type VizChart = {
  id: string;
  title: string;
  type: string;
  labels?: string[];
  data?: unknown;
  colors?: string[];
  x_label?: string;
  y_label?: string;
  stats?: Record<string, number>;
  trendline?: { x: number[]; y: number[] };
  annotations?: Record<string, string>;
  groups?: { label: string; data: number[][] }[];
  pairs?: { x_label: string; y_label: string; data: number[][]; is_diagonal: boolean; groups?: { label: string; data: number[][] }[] }[];
  color_by?: string | null;
};

function getChartHeight(type: string): string {
  switch (type) {
    case "heatmap": return "h-[440px]";
    case "pair_plot": return "h-[440px]";
    case "histograms": return "h-[400px]";
    case "violin": return "h-[360px]";
    case "kde": return "h-[300px]";
    case "confusion_matrix": return "h-[340px]";
    case "roc_curve": return "h-[320px]";
    case "box": return "h-[340px]";
    case "bar_grouped": return "h-[300px]";
    default: return "h-[280px]";
  }
}

function getChartColSpan(type: string): string {
  switch (type) {
    case "heatmap":
    case "pair_plot":
    case "histograms":
      return "md:col-span-2";
    default:
      return "";
  }
}

function VisualsTab({ data }: { data: unknown }) {
  const d = data as { charts?: VizChart[] } | null;
  const charts = d?.charts ?? [];

  if (!charts.length) {
    return (
      <div className="bg-white border border-zinc-200 rounded-xl p-12 shadow-sm text-center">
        <BarChart3 className="w-8 h-8 text-zinc-300 mx-auto mb-3" />
        <p className="text-xs font-mono text-zinc-400">No visualizations generated yet.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
      {charts.map((chart) => (
        <div key={chart.id} className={`card-interactive bg-white border border-zinc-200 rounded-xl p-5 shadow-sm ${getChartColSpan(chart.type)}`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
              {chart.title}
            </h3>
            {chart.stats && (
              <div className="flex items-center gap-3">
                {Object.entries(chart.stats).map(([k, v]) => (
                  <span key={k} className="text-[9px] font-mono text-zinc-400">
                    {k}: <span className="text-zinc-600 font-semibold">{typeof v === "number" ? v.toFixed(4) : v}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className={getChartHeight(chart.type)}>
            <RenderChart chart={chart} />
          </div>
        </div>
      ))}
    </div>
  );
}

function RenderChart({ chart }: { chart: VizChart }) {
  const CO = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#18181b",
        titleFont: { family: "var(--font-mono)", size: 10 },
        bodyFont: { family: "var(--font-mono)", size: 10 },
        borderColor: "#e4e4e7",
        borderWidth: 1,
        padding: 8,
      },
    },
  };

  /* ── Pair Plot ── */
  if (chart.type === "pair_plot") {
    const pairs = (chart.pairs ?? []) as VizChart["pairs"];
    const labels = (chart.labels ?? []) as string[];
    const n = labels.length;
    const hasColor = !!chart.color_by;
    return (
      <div className="overflow-auto h-full">
        <div className="inline-grid gap-1" style={{ gridTemplateColumns: `40px repeat(${n}, 1fr)` }}>
          {/* Corner cell + top labels */}
          <div />
          {labels.map((l) => (
            <div key={`t-${l}`} className="text-[7px] font-mono text-zinc-500 text-center truncate px-0.5">{l}</div>
          ))}
          {/* Rows */}
          {pairs?.map((p, idx) => {
            const rowIdx = Math.floor(idx / n);
            const colIdx = idx % n;
            return (
              <React.Fragment key={idx}>
                {colIdx === 0 && (
                  <div className="text-[7px] font-mono text-zinc-500 text-right pr-1 flex items-center justify-end truncate" style={{ writingMode: "vertical-lr", transform: "rotate(180deg)", height: 80 }}>
                    {labels[rowIdx]}
                  </div>
                )}
                <div className="bg-zinc-50 rounded border border-zinc-100 relative" style={{ height: 80, width: 80 }}>
                  {p.is_diagonal ? (
                    <div className="absolute inset-0 flex items-center justify-center text-[8px] font-mono text-zinc-400">
                      {labels[rowIdx]}
                    </div>
                  ) : (
                    <svg viewBox="0 0 80 80" className="w-full h-full">
                      {hasColor && p.groups ? (
                        p.groups.map((g, gi) => {
                          const xVals = g.data.map((pt) => pt[0]);
                          const yVals = g.data.map((pt) => pt[1]);
                          const xMin = Math.min(...xVals), xMax = Math.max(...xVals);
                          const yMin = Math.min(...yVals), yMax = Math.max(...yVals);
                          const xR = xMax - xMin || 1, yR = yMax - yMin || 1;
                          const colors = ["rgba(99,102,241,0.6)", "rgba(239,68,68,0.6)", "rgba(16,185,129,0.6)", "rgba(245,158,11,0.6)"];
                          return g.data.map((pt, pi) => (
                            <circle
                              key={`${gi}-${pi}`}
                              cx={4 + ((pt[0] - xMin) / xR) * 72}
                              cy={76 - ((pt[1] - yMin) / yR) * 72}
                              r="1.5"
                              fill={colors[gi % colors.length]}
                            />
                          ));
                        })
                      ) : (
                        (() => {
                          const xVals = p.data.map((pt) => pt[0]);
                          const yVals = p.data.map((pt) => pt[1]);
                          const xMin = Math.min(...xVals), xMax = Math.max(...xVals);
                          const yMin = Math.min(...yVals), yMax = Math.max(...yVals);
                          const xR = xMax - xMin || 1, yR = yMax - yMin || 1;
                          return p.data.map((pt, pi) => (
                            <circle
                              key={pi}
                              cx={4 + ((pt[0] - xMin) / xR) * 72}
                              cy={76 - ((pt[1] - yMin) / yR) * 72}
                              r="1.5"
                              fill="rgba(99,102,241,0.5)"
                            />
                          ));
                        })()
                      )}
                    </svg>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </div>
        {hasColor && (
          <div className="flex items-center gap-3 mt-2 justify-center">
            {(pairs?.[0]?.groups ?? []).map((g, i) => (
              <span key={i} className="text-[8px] font-mono text-zinc-500 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full" style={{ background: ["rgba(99,102,241,0.8)", "rgba(239,68,68,0.8)", "rgba(16,185,129,0.8)", "rgba(245,158,11,0.8)"][i % 4] }} />
                {g.label}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ── Heatmap ── */
  if (chart.type === "heatmap") {
    const labels = (chart.labels ?? []) as string[];
    const matrix = (chart.data ?? []) as unknown as { x: string; y: string; v: number }[];
    const size = labels.length;
    const cellSize = Math.floor(360 / Math.max(size, 1));
    return (
      <div className="overflow-auto h-full">
        <div className="inline-block">
          <div className="flex">
            <div className="flex flex-col justify-end pr-1" style={{ paddingTop: cellSize * 0.7 }}>
              {labels.map((l) => (
                <div key={l} className="text-[7px] font-mono text-zinc-500 text-right truncate" style={{ height: cellSize, lineHeight: `${cellSize}px` }}>
                  {l.length > 10 ? l.slice(0, 8) + ".." : l}
                </div>
              ))}
            </div>
            <div>
              <div className="flex mb-0.5">
                {labels.map((l) => (
                  <div key={l} className="text-[6px] font-mono text-zinc-400 text-center truncate -rotate-45 origin-bottom-left" style={{ width: cellSize, height: cellSize * 0.7 }}>
                    {l.length > 8 ? l.slice(0, 6) + ".." : l}
                  </div>
                ))}
              </div>
              <div className="flex flex-col">
                {labels.map((rowY) => (
                  <div key={rowY} className="flex">
                    {labels.map((colX) => {
                      const cell = matrix.find((m) => m.x === colX && m.y === rowY);
                      const v = cell?.v ?? 0;
                      const intensity = Math.abs(v);
                      const color = v >= 0
                        ? `rgba(99,102,241,${0.1 + intensity * 0.8})`
                        : `rgba(239,68,68,${0.1 + intensity * 0.8})`;
                      return (
                        <div
                          key={`${rowY}-${colX}`}
                          className="flex items-center justify-center text-[6px] font-mono border border-white/50 cursor-default transition-transform hover:scale-110 hover:z-10"
                          style={{ width: cellSize, height: cellSize, backgroundColor: color, color: intensity > 0.5 ? "white" : "#52525b" }}
                          title={`${colX} × ${rowY}: ${v.toFixed(3)}`}
                        >
                          {v.toFixed(2)}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-2 justify-center">
                <span className="text-[7px] font-mono text-zinc-400">-1.0</span>
                <div className="flex h-1.5 rounded overflow-hidden">
                  {[0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1.0].map((a) => (
                    <div key={a} className="w-3 h-full" style={{ backgroundColor: `rgba(99,102,241,${a})` }} />
                  ))}
                </div>
                <span className="text-[7px] font-mono text-zinc-400">+1.0</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ── Violin Plot (custom SVG) ── */
  if (chart.type === "violin") {
    const violinData = (chart.data ?? []) as unknown as { label: string; kde_x: number[]; kde_y: number[]; median: number; q1: number; q3: number }[];
    const maxKde = Math.max(...violinData.flatMap((d) => d.kde_y));
    const h = 300;
    const w = 600;
    const gap = w / violinData.length;
    return (
      <div className="overflow-auto h-full">
        <svg viewBox={`0 0 ${w} ${h + 40}`} className="w-full h-full">
          {violinData.map((d, i) => {
            const cx = gap * i + gap / 2;
            const halfW = gap * 0.35;
            const xMin = Math.min(...d.kde_x);
            const xMax = Math.max(...d.kde_x);
            const xRange = xMax - xMin || 1;
            const yScale = (h - 40) / maxKde;
            // Mirror violin path
            const topPath = d.kde_x.map((x, j) => {
              const px = cx + ((d.kde_x[j] - xMin) / xRange - 0.5) * halfW * 2;
              const py = h - 20 - d.kde_y[j] * yScale;
              return `${j === 0 ? "M" : "L"}${px},${py}`;
            }).join(" ");
            const botPath = [...d.kde_x].reverse().map((x, j) => {
              const ri = d.kde_x.length - 1 - j;
              const px = cx + ((d.kde_x[ri] - xMin) / xRange - 0.5) * halfW * 2;
              const py = h - 20 + d.kde_y[ri] * yScale * 0.3;
              return `L${px},${py}`;
            }).join(" ");
            return (
              <g key={d.label}>
                <path d={`${topPath} ${botPath} Z`} fill="rgba(168,85,247,0.35)" stroke="rgba(168,85,247,0.7)" strokeWidth="1" />
                {/* IQR box */}
                <rect x={cx - 3} y={h - 20 - ((d.q3 - xMin) / xRange) * (h - 40)} width={6} height={((d.q3 - d.q1) / xRange) * (h - 40)} fill="rgba(168,85,247,0.6)" rx="1" />
                {/* Median line */}
                <line x1={cx - 6} y1={h - 20 - ((d.median - xMin) / xRange) * (h - 40)} x2={cx + 6} y2={h - 20 - ((d.median - xMin) / xRange) * (h - 40)} stroke="white" strokeWidth="1.5" />
                {/* Label */}
                <text x={cx} y={h + 12} textAnchor="middle" fontSize="8" fill="#71717a" fontFamily="var(--font-mono)">
                  {d.label.length > 10 ? d.label.slice(0, 8) + ".." : d.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  /* ── KDE Plot ── */
  if (chart.type === "kde") {
    const series = (chart.data ?? []) as unknown as { label: string; x: number[]; y: number[] }[];
    const maxY = Math.max(...series.flatMap((s) => s.y));
    const allX = series.flatMap((s) => s.x);
    const xMin = Math.min(...allX), xMax = Math.max(...allX);
    const xRange = xMax - xMin || 1;
    const colors = ["rgba(99,102,241,0.7)", "rgba(239,68,68,0.7)", "rgba(16,185,129,0.7)", "rgba(245,158,11,0.7)", "rgba(168,85,247,0.7)"];
    return (
      <div className="h-full flex flex-col">
        <svg viewBox="0 0 600 240" className="w-full flex-1">
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct) => (
            <line key={pct} x1="40" y1={220 - pct * 200} x2="580" y2={220 - pct * 200} stroke="#f4f4f5" strokeWidth="1" />
          ))}
          {series.map((s, si) => {
            const pathD = s.x.map((x, j) => {
              const px = 40 + ((x - xMin) / xRange) * 540;
              const py = 220 - (s.y[j] / maxY) * 200;
              return `${j === 0 ? "M" : "L"}${px},${py}`;
            }).join(" ");
            return (
              <g key={si}>
                <path d={pathD} fill="none" stroke={colors[si % colors.length]} strokeWidth="2" />
                <path d={`${pathD} L${40 + ((s.x[s.x.length - 1] - xMin) / xRange) * 540},220 L40,220 Z`} fill={colors[si % colors.length].replace("0.7", "0.1")} />
              </g>
            );
          })}
          {/* Axes */}
          <line x1="40" y1="220" x2="580" y2="220" stroke="#d4d4d8" strokeWidth="1" />
          <line x1="40" y1="20" x2="40" y2="220" stroke="#d4d4d8" strokeWidth="1" />
        </svg>
        <div className="flex items-center gap-4 justify-center mt-1">
          {series.map((s, i) => (
            <span key={i} className="text-[8px] font-mono text-zinc-500 flex items-center gap-1">
              <span className="w-2.5 h-0.5 rounded" style={{ background: colors[i % colors.length] }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>
    );
  }

  /* ── Confusion Matrix ── */
  if (chart.type === "confusion_matrix") {
    const labels = (chart.labels ?? []) as string[];
    const matrix = (chart.data ?? []) as unknown as { actual: string; predicted: string; value: number }[];
    const maxVal = Math.max(...matrix.map((m) => m.value));
    const size = labels.length;
    const cellSize = Math.min(Math.floor(280 / Math.max(size, 1)), 70);
    return (
      <div className="flex flex-col items-center h-full justify-center">
        <div className="text-[8px] font-mono text-zinc-400 mb-2 tracking-wider uppercase">Predicted</div>
        <div className="flex">
          <div className="flex flex-col justify-center pr-1">
            <div className="text-[8px] font-mono text-zinc-400 -rotate-90 origin-center whitespace-nowrap mb-4">Actual</div>
            {labels.map((l) => (
              <div key={l} className="text-[8px] font-mono text-zinc-500 text-right pr-1 flex items-center justify-end" style={{ height: cellSize }}>
                {l}
              </div>
            ))}
          </div>
          <div>
            <div className="flex mb-0.5">
              {labels.map((l) => (
                <div key={l} className="text-[7px] font-mono text-zinc-500 text-center" style={{ width: cellSize }}>{l}</div>
              ))}
            </div>
            <div className="flex flex-col">
              {labels.map((rowLabel) => (
                <div key={rowLabel} className="flex">
                  {labels.map((colLabel) => {
                    const cell = matrix.find((m) => m.actual === rowLabel && m.predicted === colLabel);
                    const val = cell?.value ?? 0;
                    const isDiag = rowLabel === colLabel;
                    const intensity = maxVal > 0 ? val / maxVal : 0;
                    const bg = isDiag
                      ? `rgba(16,185,129,${0.15 + intensity * 0.7})`
                      : val > 0
                        ? `rgba(239,68,68,${0.1 + intensity * 0.6})`
                        : "rgba(244,244,245,0.5)";
                    return (
                      <div
                        key={`${rowLabel}-${colLabel}`}
                        className="flex items-center justify-center font-mono font-bold border border-white/80 transition-transform hover:scale-105"
                        style={{
                          width: cellSize, height: cellSize,
                          backgroundColor: bg,
                          color: intensity > 0.4 ? "white" : "#52525b",
                          fontSize: size > 5 ? "9px" : "11px",
                        }}
                        title={`Actual: ${rowLabel} → Predicted: ${colLabel}: ${val}`}
                      >
                        {val}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 mt-3">
          <span className="text-[8px] font-mono text-emerald-600 flex items-center gap-1"><span className="w-2 h-2 rounded bg-emerald-500" /> Correct</span>
          <span className="text-[8px] font-mono text-red-500 flex items-center gap-1"><span className="w-2 h-2 rounded bg-red-400" /> Misclassified</span>
        </div>
      </div>
    );
  }

  /* ── ROC Curve ── */
  if (chart.type === "roc_curve") {
    const rocData = (chart.data ?? {}) as { fpr: number[]; tpr: number[] };
    const aucVal = chart.stats?.auc ?? 0;
    return (
      <div className="h-full flex flex-col">
        <svg viewBox="0 0 400 280" className="w-full flex-1">
          {/* Grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((p) => (
            <g key={p}>
              <line x1="50" y1={260 - p * 240} x2="380" y2={260 - p * 240} stroke="#f4f4f5" strokeWidth="1" />
              <text x="45" y={264 - p * 240} textAnchor="end" fontSize="8" fill="#a1a1aa" fontFamily="var(--font-mono)">{p.toFixed(1)}</text>
            </g>
          ))}
          {/* Diagonal (random classifier) */}
          <line x1="50" y1="260" x2="380" y2="20" stroke="#d4d4d8" strokeWidth="1" strokeDasharray="4,3" />
          {/* ROC curve */}
          {rocData.fpr.length > 1 && (
            <path
              d={rocData.fpr.map((fpr, i) => {
                const x = 50 + fpr * 330;
                const y = 260 - rocData.tpr[i] * 240;
                return `${i === 0 ? "M" : "L"}${x},${y}`;
              }).join(" ")}
              fill="rgba(99,102,241,0.1)"
              stroke="rgba(99,102,241,0.8)"
              strokeWidth="2.5"
            />
          )}
          {/* Fill area */}
          {rocData.fpr.length > 1 && (
            <path
              d={`${rocData.fpr.map((fpr, i) => {
                const x = 50 + fpr * 330;
                const y = 260 - rocData.tpr[i] * 240;
                return `${i === 0 ? "M" : "L"}${x},${y}`;
              }).join(" ")} L380,260 L50,260 Z`}
              fill="rgba(99,102,241,0.15)"
            />
          )}
          {/* Axes */}
          <line x1="50" y1="260" x2="380" y2="260" stroke="#d4d4d8" strokeWidth="1" />
          <line x1="50" y1="20" x2="50" y2="260" stroke="#d4d4d8" strokeWidth="1" />
          <text x="215" y="278" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="var(--font-mono)">False Positive Rate</text>
          <text x="15" y="140" textAnchor="middle" fontSize="9" fill="#71717a" fontFamily="var(--font-mono)" transform="rotate(-90,15,140)">True Positive Rate</text>
        </svg>
        <div className="text-center mt-1">
          <span className="text-[9px] font-mono text-indigo-600 font-semibold">AUC = {aucVal.toFixed(4)}</span>
        </div>
      </div>
    );
  }

  /* ── Predicted vs Actual ── */
  if (chart.type === "pred_vs_actual") {
    const points = (chart.data ?? []) as number[][];
    const trend = chart.trendline;
    return (
      <Scatter
        data={{
          datasets: [
            {
              label: "Predictions",
              data: points.map((p) => ({ x: p[0], y: p[1] })),
              backgroundColor: "rgba(99,102,241,0.4)",
              pointRadius: 3,
              pointHoverRadius: 5,
            },
            ...(trend ? [{
              label: "Perfect (y=x)",
              data: trend.x.map((x, i) => ({ x, y: trend.y[i] })),
              type: "line" as const,
              borderColor: "rgba(239,68,68,0.7)",
              borderWidth: 1.5,
              pointRadius: 0,
              fill: false,
              borderDash: [5, 3],
            } as never] : []),
          ],
        }}
        options={{
          ...CO,
          plugins: {
            ...CO.plugins,
            legend: { display: true, position: "top" as const, labels: { boxWidth: 8, padding: 8, font: { size: 9, family: "var(--font-mono)" } } },
          },
          scales: {
            x: { title: { display: true, text: chart.x_label ?? "Actual", font: { size: 9, family: "var(--font-mono)" } }, grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8 } } },
            y: { title: { display: true, text: chart.y_label ?? "Predicted", font: { size: 9, family: "var(--font-mono)" } }, grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8 } } },
          },
        }}
      />
    );
  }

  /* ── Scatter with Trendline ── */
  if (chart.type === "scatter" && chart.trendline) {
    const scatterData = (chart.data ?? []) as number[][];
    const trend = chart.trendline;
    return (
      <Scatter
        data={{
          datasets: [
            {
              label: "Data",
              data: scatterData.map((p) => ({ x: p[0], y: p[1] })),
              backgroundColor: "rgba(99,102,241,0.4)",
              pointRadius: 3,
              pointHoverRadius: 5,
            },
            {
              label: "Trend",
              data: trend.x.map((x, i) => ({ x, y: trend.y[i] })),
              type: "line",
              borderColor: "rgba(239,68,68,0.8)",
              borderWidth: 2,
              pointRadius: 0,
              fill: false,
              borderDash: [5, 3],
            } as never,
          ],
        }}
        options={{
          ...CO,
          plugins: {
            ...CO.plugins,
            legend: { display: true, position: "top" as const, labels: { boxWidth: 8, padding: 8, font: { size: 9, family: "var(--font-mono)" } } },
            tooltip: {
              ...CO.plugins.tooltip,
              callbacks: {
                afterBody: (items) => {
                  if (items[0]?.datasetIndex === 0 && chart.stats) {
                    return [`r = ${chart.stats.r}`, `R² = ${chart.stats.r_squared}`, `slope = ${chart.stats.slope}`];
                  }
                  return [];
                },
              },
            },
          },
          scales: {
            x: { title: { display: true, text: chart.x_label ?? "", font: { size: 9, family: "var(--font-mono)" } }, grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8 } } },
            y: { title: { display: true, text: chart.y_label ?? "", font: { size: 9, family: "var(--font-mono)" } }, grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8 } } },
          },
        }}
      />
    );
  }

  /* ── Grouped Scatter ── */
  if (chart.type === "scatter_grouped") {
    const series = (chart.data ?? []) as unknown as { label: string; data: number[][] }[];
    const colors = chart.colors ?? _defaultColors(series.length);
    return (
      <Scatter
        data={{
          datasets: series.map((s, i) => ({
            label: s.label,
            data: s.data.map((p) => ({ x: p[0], y: p[1] })),
            backgroundColor: colors[i] ?? "rgba(99,102,241,0.5)",
            pointRadius: 3,
            pointHoverRadius: 5,
          })),
        }}
        options={{
          ...CO,
          plugins: { ...CO.plugins, legend: { display: true, position: "top" as const, labels: { boxWidth: 8, padding: 8, font: { size: 9, family: "var(--font-mono)" } } } },
          scales: {
            x: { title: { display: true, text: chart.x_label ?? "", font: { size: 9, family: "var(--font-mono)" } }, grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8 } } },
            y: { title: { display: true, text: chart.y_label ?? "", font: { size: 9, family: "var(--font-mono)" } }, grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8 } } },
          },
        }}
      />
    );
  }

  /* ── Grouped Bar ── */
  if (chart.type === "bar_grouped") {
    const labels = (chart.labels ?? []) as string[];
    const groups = (chart.data ?? []) as unknown as { label: string; data: number[] }[];
    const colors = chart.colors ?? _defaultColors(groups.length);
    return (
      <Bar
        data={{
          labels,
          datasets: groups.map((g, i) => ({
            label: g.label,
            data: g.data,
            backgroundColor: colors[i],
            borderRadius: 3,
          })),
        }}
        options={{
          ...CO,
          plugins: { ...CO.plugins, legend: { display: true, position: "top" as const, labels: { boxWidth: 8, padding: 8, font: { size: 9, family: "var(--font-mono)" } } } },
          scales: {
            x: { grid: { display: false }, ticks: { color: "#a1a1aa", font: { size: 8, family: "var(--font-mono)" } } },
            y: { grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8, family: "var(--font-mono)" } } },
          },
        }}
      />
    );
  }

  /* ── Horizontal Bar ── */
  if (chart.type === "bar_horizontal") {
    return (
      <Bar
        data={{
          labels: chart.labels ?? [],
          datasets: [{ data: (chart.data ?? []) as number[], backgroundColor: chart.colors ?? "rgba(99,102,241,0.7)", borderRadius: 3, barThickness: 16 }],
        }}
        options={{
          ...CO, indexAxis: "y" as const,
          scales: {
            x: { grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8, family: "var(--font-mono)" } } },
            y: { grid: { display: false }, ticks: { color: "#71717a", font: { size: 9, family: "var(--font-mono)" } } },
          },
        }}
      />
    );
  }

  /* ── Histograms (small multiples) ── */
  if (chart.type === "histograms") {
    const hists = (chart.data ?? []) as unknown as { label: string; counts: number[]; bins: number[]; mean: number; std: number; skew: number; kurtosis: number }[];
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 h-full">
        {hists.map((h) => (
          <div key={h.label} className="bg-zinc-50 rounded-lg p-2.5 border border-zinc-100">
            <p className="text-[8px] font-mono text-zinc-500 mb-0.5 truncate">{h.label}</p>
            <p className="text-[7px] font-mono text-zinc-400 mb-1">μ={h.mean} σ={h.std}</p>
            <div className="h-[calc(100%-32px)]">
              <Bar
                data={{
                  labels: h.bins.slice(0, -1).map((b) => b.toFixed(1)),
                  datasets: [{ data: h.counts, backgroundColor: "rgba(99,102,241,0.5)", borderColor: "rgba(99,102,241,0.8)", borderWidth: 1, borderRadius: 2 }],
                }}
                options={{ ...CO, scales: { x: { display: false }, y: { display: false } } }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  /* ── Box Plot ── */
  if (chart.type === "box" && chart.data) {
    const boxData = (chart.data ?? []) as unknown as { label: string; min: number; q1: number; median: number; q3: number; max: number; mean: number; outliers: number; iqr: number }[];
    const labels = boxData.map((d) => d.label);
    const q1 = boxData.map((d) => d.q1);
    const median = boxData.map((d) => d.median);
    return (
      <div className="flex gap-4 h-full">
        <div className="flex-1">
          <Bar
            data={{
              labels,
              datasets: [
                { data: q1, backgroundColor: "rgba(168,85,247,0.3)", borderColor: "rgba(168,85,247,0.6)", borderWidth: 1, borderRadius: 2, barPercentage: 0.6 },
                { data: median.map((m, i) => m - q1[i]), backgroundColor: "rgba(168,85,247,0.7)", borderColor: "rgba(168,85,247,0.9)", borderWidth: 1, borderRadius: 2, barPercentage: 0.6 },
                { data: boxData.map((d) => d.q3 - d.median), backgroundColor: "rgba(168,85,247,0.5)", borderColor: "rgba(168,85,247,0.7)", borderWidth: 1, borderRadius: 2, barPercentage: 0.6 },
              ],
            }}
            options={{
              ...CO, indexAxis: "y" as const,
              plugins: {
                ...CO.plugins,
                tooltip: {
                  ...CO.plugins.tooltip,
                  callbacks: {
                    label: (ctx) => {
                      const d = boxData[ctx.dataIndex];
                      return [`Median: ${d.median}`, `Q1: ${d.q1} | Q3: ${d.q3}`, `IQR: ${d.iqr}`, `Range: ${d.min} — ${d.max}`, `Outliers: ${d.outliers}`];
                    },
                  },
                },
              },
              scales: {
                x: { stacked: true, grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8, family: "var(--font-mono)" } } },
                y: { stacked: true, grid: { display: false }, ticks: { color: "#71717a", font: { size: 8, family: "var(--font-mono)" } } },
              },
            }}
          />
        </div>
        <div className="w-24 flex flex-col justify-center space-y-1.5">
          {boxData.slice(0, 8).map((d) => (
            <div key={d.label} className="text-[7px] font-mono">
              <span className="text-zinc-400">{d.label.slice(0, 7)}:</span>
              <span className="text-zinc-600 ml-1">μ={d.mean}</span>
              {d.outliers > 0 && <span className="text-red-500 ml-1">({d.outliers}↑)</span>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ── Standard Bar ── */
  if (chart.type === "bar") {
    return (
      <Bar
        data={{
          labels: chart.labels ?? [],
          datasets: [{ data: (chart.data ?? []) as number[], backgroundColor: chart.colors ?? "rgba(99,102,241,0.7)", borderRadius: 4, barThickness: 24 }],
        }}
        options={{
          ...CO,
          scales: {
            x: { grid: { display: false }, ticks: { color: "#a1a1aa", font: { size: 8, family: "var(--font-mono)" }, maxRotation: 45 } },
            y: { grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8, family: "var(--font-mono)" } }, title: chart.y_label ? { display: true, text: chart.y_label, font: { size: 8, family: "var(--font-mono)" } } : undefined },
          },
        }}
      />
    );
  }

  /* ── Doughnut / Pie ── */
  if (chart.type === "doughnut" || chart.type === "pie") {
    const Comp = chart.type === "doughnut" ? Doughnut : Pie;
    return (
      <Comp
        data={{
          labels: chart.labels ?? [],
          datasets: [{ data: (chart.data ?? []) as number[], backgroundColor: chart.colors ?? ["rgba(99,102,241,0.7)", "rgba(245,158,11,0.7)", "rgba(16,185,129,0.7)", "rgba(239,68,68,0.7)"], borderWidth: 2, borderColor: "#fff" }],
        }}
        options={{
          ...CO,
          plugins: {
            ...CO.plugins,
            legend: { display: true, position: "bottom" as const, labels: { boxWidth: 8, padding: 10, font: { size: 9, family: "var(--font-mono)" } } },
            tooltip: {
              ...CO.plugins.tooltip,
              callbacks: {
                label: (ctx) => {
                  const total = ctx.dataset.data.reduce((a, b) => (a as number) + (b as number), 0) as number;
                  const pct = ((ctx.parsed as number) / total * 100).toFixed(1);
                  return `${ctx.label}: ${ctx.parsed} (${pct}%)`;
                },
              },
            },
          },
        }}
      />
    );
  }

  /* ── Scatter (basic) ── */
  if (chart.type === "scatter") {
    const raw = (chart.data ?? []) as number[][];
    return (
      <Scatter
        data={{
          datasets: [{ data: raw.map((p) => ({ x: p[0], y: p[1] })), backgroundColor: "rgba(99,102,241,0.4)", pointRadius: 3, pointHoverRadius: 5 }],
        }}
        options={{
          ...CO,
          scales: {
            x: { title: { display: true, text: chart.x_label ?? "", font: { size: 9, family: "var(--font-mono)" } }, grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8 } } },
            y: { title: { display: true, text: chart.y_label ?? "", font: { size: 9, family: "var(--font-mono)" } }, grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8 } } },
          },
        }}
      />
    );
  }

  /* ── Line ── */
  if (chart.type === "line") {
    return (
      <Line
        data={{
          labels: chart.labels ?? [],
          datasets: [{ data: (chart.data ?? []) as number[], borderColor: "rgba(99,102,241,0.8)", backgroundColor: "rgba(99,102,241,0.1)", fill: true, tension: 0.3, pointRadius: 0, pointHoverRadius: 4 }],
        }}
        options={{
          ...CO,
          scales: {
            x: { grid: { display: false }, ticks: { color: "#a1a1aa", font: { size: 8 }, maxTicksLimit: 10 } },
            y: { grid: { color: "#f4f4f5" }, ticks: { color: "#a1a1aa", font: { size: 8 } }, title: chart.y_label ? { display: true, text: chart.y_label, font: { size: 8, family: "var(--font-mono)" } } : undefined },
          },
        }}
      />
    );
  }

  return <div className="h-full flex items-center justify-center text-[10px] text-zinc-400 font-mono">Unsupported: {chart.type}</div>;
}

function _defaultColors(n: number) {
  const c = ["rgba(99,102,241,0.7)", "rgba(239,68,68,0.7)", "rgba(16,185,129,0.7)", "rgba(245,158,11,0.7)", "rgba(168,85,247,0.7)", "rgba(14,165,233,0.7)"];
  return Array.from({ length: n }, (_, i) => c[i % c.length]);
}
