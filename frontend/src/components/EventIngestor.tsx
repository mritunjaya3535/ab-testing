"use client";
import React, { useState, useEffect } from "react";
import { UploadCloud, Zap, Database, CheckCircle, AlertTriangle, Send, FilePlus } from "lucide-react";

interface Experiment {
  id: string;
  name: string;
}

interface EventIngestorProps {
  backendUrl: string;
  onSimulationComplete: (experimentId: string) => void;
}

export default function EventIngestor({ backendUrl, onSimulationComplete }: EventIngestorProps) {
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [selectedExpId, setSelectedExpId] = useState("");

  const [userId, setUserId] = useState("user-999");
  const [metricName, setMetricName] = useState("checkout_conversion");
  const [value, setValue] = useState(1.0);
  const [variant, setVariant] = useState("TREATMENT");

  const [statusMsg, setStatusMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    fetch(`${backendUrl}/api/experiments`)
      .then(res => res.json())
      .then(data => {
        setExperiments(data);
        if (data.length > 0) setSelectedExpId(data[0].id);
      })
      .catch(e => console.error(e));
  }, [backendUrl]);

  const showStatus = (msg: string, error = false) => {
    setStatusMsg(msg);
    setIsError(error);
    setTimeout(() => setStatusMsg(""), 8000);
  };

  const handleSingleEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      userId,
      experimentId: selectedExpId,
      metricName,
      value: parseFloat(value.toString()),
      variant,
      timestamp: new Date().toISOString()
    };

    try {
      const res = await fetch(`${backendUrl}/api/events/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        showStatus(data.message || "Event streamed successfully!");
      } else {
        showStatus("Failed to ingest streaming event.", true);
      }
    } catch {
      showStatus("Connection failed — is the backend running?", true);
    }
  };

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    if (selectedExpId) {
      formData.append("experimentId", selectedExpId);
    }

    try {
      const res = await fetch(`${backendUrl}/api/events/upload`, {
        method: "POST",
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        showStatus(data.message || "File ingested successfully!");
        setFile(null);
      } else {
        const errData = await res.json();
        showStatus(errData.error || "File upload failed.", true);
      }
    } catch {
      showStatus("Connection failed.", true);
    } finally {
      setUploading(false);
    }
  };

  const runSimulation = async () => {
    setSimulating(true);
    try {
      const res = await fetch(`${backendUrl}/api/simulation/run-checkout`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        showStatus(data.message || "Simulation complete! Redirection in progress...");
        if (data.experiment) {
          setTimeout(() => onSimulationComplete(data.experiment.id), 1800);
        }
      } else {
        showStatus("Simulation run failed. Ensure MongoDB service is running.", true);
      }
    } catch {
      showStatus("Connection error running simulation.", true);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-gray-800">
      {/* Page Header */}
      <div>
        <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-0.5">Pipeline</p>
        <h1 className="text-2xl font-black text-gray-900 tracking-tight">Data Ingestion</h1>
        <p className="text-gray-500 mt-0.5 text-sm">Ingest raw events, upload CSV logs, or trigger a full case study simulation.</p>
      </div>

      {/* Status Banner */}
      {statusMsg && (
        <div className={`p-4 rounded-xl flex items-start gap-3 animate-slide-up border ${
          isError
            ? "bg-rose-50 border-rose-100 text-rose-800"
            : "bg-emerald-50 border-emerald-100 text-emerald-800"
        }`}>
          {isError
            ? <AlertTriangle className="h-5 w-5 shrink-0 text-rose-500 mt-0.5" />
            : <CheckCircle className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          }
          <p className="text-sm font-semibold">{statusMsg}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Case Study Simulator */}
        <div className="bg-white border border-gray-200/60 rounded-xl p-6 flex flex-col justify-between space-y-5 shadow-sm">
          <div className="space-y-4">
            <div className="border-b border-gray-100 pb-3 flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-amber-50 flex items-center justify-center">
                <Zap className="h-4 w-4 text-amber-500" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">Case Study Simulator</h2>
                <p className="text-xs text-gray-400">Full pre-seeded A/B dataset</p>
              </div>
            </div>

            <p className="text-xs text-gray-500 leading-relaxed font-normal">
              Seeds a realistic checkout experiment with 235K+ events — pre-experiment baselines, live conversion/revenue/latency metrics, and a simulated guardrail breach on Day 3.
            </p>

            <div className="bg-gray-50/85 border border-gray-100 rounded-xl p-4 space-y-2 text-xs text-gray-500 shadow-3xs leading-relaxed">
              {[
                ["Experiment", "V2 Checkout Flow Redesign"],
                ["Users", "4,800 (50/50 split)"],
                ["Pre-period", "14 days baseline (CUPED)"],
                ["Live period", "7 days post-launch events"],
                ["Anomaly", "Latency spike Day 3"],
                ["Outcome", "Significant conversion lift +15.9%"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start gap-2">
                  <span className="font-bold text-gray-400 w-20 shrink-0">{k}:</span>
                  <span className="text-gray-600">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={runSimulation}
            disabled={simulating}
            className={`w-full flex items-center justify-center gap-2 py-3 text-sm font-bold rounded-xl transition-all shadow-sm ${
              simulating
                ? "bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200"
                : "bg-amber-500 hover:bg-amber-600 text-white hover:scale-[1.01]"
            }`}
          >
            <Database className="h-4 w-4" />
            {simulating ? "Seeding 235K+ Events..." : "Run Case Study Simulation"}
          </button>
        </div>

        {/* Card 2: Batch CSV Upload */}
        <div className="bg-white border border-gray-200/60 rounded-xl p-6 space-y-4 shadow-sm">
          <div className="border-b border-gray-100 pb-3 flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-50 flex items-center justify-center">
              <FilePlus className="h-4 w-4 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Batch CSV / JSON Upload</h2>
              <p className="text-xs text-gray-400">Import event logs from file</p>
            </div>
          </div>

          <form onSubmit={handleFileUpload} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Target Experiment</label>
              <select
                value={selectedExpId}
                onChange={e => setSelectedExpId(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-gray-800 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white outline-none cursor-pointer"
              >
                <option value="">— From file's experimentId field —</option>
                {experiments.map(e => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
            </div>

            {/* Drop Zone */}
            <div
              onDragOver={e => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]) }}
              className={`relative rounded-xl border-2 border-dashed h-36 flex flex-col items-center justify-center cursor-pointer transition-all ${
                dragOver
                  ? "border-emerald-400 bg-emerald-50"
                  : file
                  ? "border-emerald-300 bg-emerald-50/40"
                  : "border-gray-200 bg-gray-50/50 hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              <input
                type="file"
                accept=".csv,.json"
                onChange={e => { if (e.target.files?.[0]) setFile(e.target.files[0]) }}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <UploadCloud className={`h-8 w-8 mb-2 transition-colors ${file ? "text-emerald-500" : "text-gray-300"}`} />
              <p className={`text-xs font-semibold ${file ? "text-emerald-700" : "text-gray-500"}`}>
                {file ? file.name : "Drag & drop or click to browse"}
              </p>
              <p className="text-[10px] text-gray-400 mt-0.5 font-normal">Supports .csv and .json</p>
            </div>

            <div className="text-[10px] text-gray-400 bg-gray-50 rounded-lg px-3 py-2 border border-gray-100 font-normal leading-relaxed">
              <span className="font-bold text-gray-500">Required columns: </span>
              userId, experimentId, metricName, value, timestamp, isPreExperiment
            </div>

            <button
              type="submit"
              disabled={uploading || !file}
              className={`w-full py-2.5 text-sm font-bold rounded-xl transition-all shadow-sm ${
                uploading || !file
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white hover:scale-[1.01]"
              }`}
            >
              {uploading ? "Ingesting..." : "Upload & Ingest File"}
            </button>
          </form>
        </div>

        {/* Card 3: Single Event Stream */}
        <div className="bg-white border border-gray-200/60 rounded-xl p-6 space-y-4 shadow-sm">
          <div className="border-b border-gray-100 pb-3 flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center">
              <Send className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Stream Single Event</h2>
              <p className="text-xs text-gray-400">Simulate a real-time client event</p>
            </div>
          </div>

          <form onSubmit={handleSingleEventSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-gray-500 uppercase tracking-wider">User ID</label>
                <input
                  type="text"
                  required
                  value={userId}
                  onChange={e => setUserId(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-gray-905 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-gray-500 uppercase tracking-wider">Variant</label>
                <select
                  value={variant}
                  onChange={e => setVariant(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-gray-905 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white outline-none cursor-pointer"
                >
                  <option value="CONTROL">CONTROL</option>
                  <option value="TREATMENT">TREATMENT</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-gray-500 uppercase tracking-wider">Metric Name</label>
                <input
                  type="text"
                  required
                  value={metricName}
                  onChange={e => setMetricName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-gray-905 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-gray-500 uppercase tracking-wider">Value</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={value}
                  onChange={e => setValue(parseFloat(e.target.value) || 0)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-gray-905 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-500 uppercase tracking-wider">Experiment</label>
              <select
                value={selectedExpId}
                onChange={e => setSelectedExpId(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-805 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white outline-none cursor-pointer"
              >
                {experiments.map(e => (
                  <option key={e.id} value={e.id}>{e.name} · {e.id.substring(0, 8)}…</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg py-2.5 w-full flex items-center justify-center gap-1.5 transition-all shadow-2xs hover:scale-[1.01] mt-2"
            >
              <Send className="h-3.5 w-3.5" /> Stream Event
            </button>
          </form>

          <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl px-4 py-3 text-[11px] text-emerald-700 font-normal leading-relaxed">
            <p className="font-bold mb-0.5">Real-time streaming</p>
            <p className="opacity-90">
              Events are immediately processed by the ingestion engine and available for sequential analysis within seconds.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
