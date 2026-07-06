"use client";
import React, { useState, useEffect } from "react";
import {
  ArrowLeft, Play, Pause, Square, AlertOctagon, ShieldAlert, Award,
  FileText, Activity, CheckCircle, AlertTriangle, TrendingUp, TrendingDown, Cpu
} from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, BarChart, Bar, ReferenceLine, Cell
} from "recharts";

// ── Markdown Renderer ──────────────────────────────────────────────────────
function parseInline(text: string) {
  const parts = text.split(/\*\*([^*]+)\*\*/);
  return parts.map((part, i) =>
    i % 2 === 1
      ? <strong key={i} className="font-bold text-gray-900">{part}</strong>
      : part
  );
}

function Markdown({ text }: { text: string }) {
  if (!text) return null;
  return (
    <div className="space-y-3 text-sm text-gray-600 leading-relaxed font-normal">
      {text.split("\n").map((line, idx) => {
        const clean = line.trim();
        if (!clean) return <div key={idx} className="h-1.5" />;
        if (clean.startsWith("# ")) return <h1 key={idx} className="text-xl font-black text-gray-900 mt-5 pb-2 border-b border-gray-100">{clean.slice(2)}</h1>;
        if (clean.startsWith("## ")) return <h2 key={idx} className="text-lg font-bold text-gray-900 mt-4">{clean.slice(3)}</h2>;
        if (clean.startsWith("### ")) return <h3 key={idx} className="text-base font-bold text-gray-800 mt-3">{clean.slice(4)}</h3>;
        if (clean.startsWith("- ")) return <ul key={idx} className="list-disc list-inside ml-3 space-y-1"><li>{parseInline(clean.slice(2))}</li></ul>;
        if (clean === "---") return <hr key={idx} className="border-gray-100 my-4" />;
        return <p key={idx}>{parseInline(clean)}</p>;
      })}
    </div>
  );
}

// ── Custom Tooltip for charts ──────────────────────────────────────────────
const LightTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-md px-3.5 py-2.5 text-xs">
      <p className="font-bold text-gray-700 mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">
          {p.name}: <span className="text-gray-900">{typeof p.value === "number" ? p.value.toFixed(4) : p.value}</span>
        </p>
      ))}
    </div>
  );
};

interface Experiment {
  id: string;
  name: string;
  hypothesis: string;
  description: string;
  status: "DRAFT" | "RUNNING" | "PAUSED" | "CONCLUDED";
  primaryMetric: string;
  primaryMetricType: "CONVERSION" | "CONTINUOUS";
  baselineRate: number;
  expectedRunwayDays: number;
  dailyTraffic: number;
  requiredSampleSize: number;
  memoSource?: string;
  decisionMemo?: string;
  results?: {
    controlUsers: number;
    treatmentUsers: number;
    controlMetricVal: number;
    treatmentMetricVal: number;
    lift: number;
    liftPercent: number;
    pValue: number;
    statisticallySignificant: boolean;
    confidenceIntervalStart: number;
    confidenceIntervalEnd: number;
    cupedControlMetricVal: number;
    cupedTreatmentMetricVal: number;
    cupedPValue: number;
    cupedStatisticallySignificant: boolean;
    cupedConfidenceIntervalStart: number;
    cupedConfidenceIntervalEnd: number;
    cupedApplied: boolean;
    srmPValue: number;
    srmDetected: boolean;
    sequentialLooks: Array<{
      lookIndex: number;
      totalUsers: number;
      informationFraction: number;
      zScore: number;
      boundaryOBF: number;
      earlySignificance: boolean;
      timestamp: string;
    }>;
  };
  guardrailMetrics?: Array<{
    name: string;
    metricType: string;
    safetyThreshold: number;
    thresholdOperator: string;
    currentValue: number;
    breached: boolean;
  }>;
}

interface ExperimentDetailProps {
  experimentId: string;
  onBack: () => void;
  backendUrl: string;
}

export default function ExperimentDetail({ experimentId, onBack, backendUrl }: ExperimentDetailProps) {
  const [experiment, setExperiment] = useState<Experiment | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [explainingAnomaly, setExplainingAnomaly] = useState(false);
  const [ciView, setCiView] = useState<"raw" | "cuped">("raw");
  const [isMounted, setIsMounted] = useState(false);

  const fetchDetails = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/experiments/${experimentId}`);
      if (res.ok) setExperiment(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
    setIsMounted(true);
  }, [experimentId]);

  const handleCalculate = async () => {
    setCalculating(true);
    try {
      const res = await fetch(`${backendUrl}/api/reports/calculate/${experimentId}`);
      if (res.ok) setExperiment(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setCalculating(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      const res = await fetch(`${backendUrl}/api/experiments/${experimentId}/status?status=${newStatus}`, { method: "POST" });
      if (res.ok) setExperiment(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const handleExplainAnomaly = async () => {
    setExplainingAnomaly(true);
    try {
      const timeSeries = [
        { day: "Day 1", latency: 310 }, { day: "Day 2", latency: 315 },
        { day: "Day 3 (Spike)", latency: 560 }, { day: "Day 4", latency: 320 },
        { day: "Day 5", latency: 312 }, { day: "Day 6", latency: 318 }, { day: "Day 7", latency: 315 }
      ];
      const res = await fetch(`${backendUrl}/api/reports/${experimentId}/anomaly?metricName=checkout_latency`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(timeSeries)
      });
      if (res.ok) await fetchDetails();
    } catch (e) {
      console.error(e);
    } finally {
      setExplainingAnomaly(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-gray-400">
        <Activity className="h-10 w-10 animate-pulse text-emerald-500" />
        <p className="text-sm font-semibold">Loading experiment analytics...</p>
      </div>
    );
  }

  if (!experiment) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-gray-400">
        <p className="text-sm">Experiment not found.</p>
        <button onClick={onBack} className="bg-emerald-700 text-white px-4 py-2 text-xs font-bold rounded-xl shadow-sm">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const { results, guardrailMetrics = [] } = experiment;
  const hasResults = results != null;
  const totalAssigned = hasResults ? (results.controlUsers + results.treatmentUsers) : 0;
  const targetTotal = experiment.requiredSampleSize * 2;
  const pctProgress = targetTotal > 0 ? Math.min(100, (totalAssigned / targetTotal) * 100) : 0;

  const srmDetected = results?.srmDetected;
  const hasBreaches = guardrailMetrics.some(g => g.breached);

  const showCuped = results?.cupedApplied;
  const ciStart = ciView === "cuped" && showCuped ? results.cupedConfidenceIntervalStart : results?.confidenceIntervalStart;
  const ciEnd = ciView === "cuped" && showCuped ? results.cupedConfidenceIntervalEnd : results?.confidenceIntervalEnd;
  const pVal = ciView === "cuped" && showCuped ? results.cupedPValue : results?.pValue;
  const isSig = ciView === "cuped" && showCuped ? results.cupedStatisticallySignificant : results?.statisticallySignificant;
  const controlVal = ciView === "cuped" && showCuped ? results.cupedControlMetricVal : results?.controlMetricVal;
  const treatmentVal = ciView === "cuped" && showCuped ? results.cupedTreatmentMetricVal : results?.treatmentMetricVal;

  const getCiData = () => {
    if (!results) return [];
    const cVal = results.controlMetricVal;
    const tVal = results.treatmentMetricVal;
    const rawCiHalf = (results.confidenceIntervalEnd - results.confidenceIntervalStart) / 2;
    let list = [
      { name: "Control", val: cVal, ciMin: cVal, ciMax: cVal },
      { name: "Treatment", val: tVal, ciMin: tVal - rawCiHalf, ciMax: tVal + rawCiHalf }
    ];
    if (results.cupedApplied) {
      const ctVal = results.cupedTreatmentMetricVal;
      const cupedHalf = (results.cupedConfidenceIntervalEnd - results.cupedConfidenceIntervalStart) / 2;
      list.push({ name: "Treatment (CUPED)", val: ctVal, ciMin: ctVal - cupedHalf, ciMax: ctVal + cupedHalf });
    }
    return list;
  };

  const getSequentialData = () => {
    if (!results?.sequentialLooks?.length) return [
      { label: "0%", boundary: 8, z: 0 },
      { label: "25%", boundary: 3.92, z: 1.15 },
      { label: "50%", boundary: 2.77, z: 1.84 },
      { label: "75%", boundary: 2.26, z: 2.10 },
      { label: "100%", boundary: 1.96, z: 2.85 },
    ];
    return results.sequentialLooks.map(look => ({
      label: `${Math.round(look.informationFraction * 100)}%`,
      boundary: parseFloat(look.boundaryOBF.toFixed(3)),
      negativeBoundary: -parseFloat(look.boundaryOBF.toFixed(3)),
      z: parseFloat(look.zScore.toFixed(3)),
      timestamp: new Date(look.timestamp).toLocaleDateString(),
    }));
  };

  const BAR_COLORS = ["#86efac", "#059669", "#047857"];

  return (
    <div className="space-y-6 animate-fade-in text-gray-800">
      {/* Action Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-emerald-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Hub
        </button>

        <div className="flex flex-wrap gap-2.5">
          {experiment.status === "DRAFT" && (
            <button
              onClick={() => handleStatusChange("RUNNING")}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Start Experiment
            </button>
          )}

          {experiment.status === "RUNNING" && (
            <>
              <button
                onClick={() => handleStatusChange("PAUSED")}
                className="flex items-center gap-1.5 px-4 py-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold rounded-xl hover:bg-amber-100 transition-colors"
              >
                <Pause className="h-3.5 w-3.5 fill-current" /> Pause
              </button>
              <button
                onClick={() => handleStatusChange("CONCLUDED")}
                className="bg-emerald-705 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
              >
                <Square className="h-3.5 w-3.5 fill-current" /> Conclude & Analyze
              </button>
            </>
          )}

          {experiment.status === "PAUSED" && (
            <button
              onClick={() => handleStatusChange("RUNNING")}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Resume
            </button>
          )}

          <button
            onClick={handleCalculate}
            disabled={calculating || experiment.status === "DRAFT"}
            className={`flex items-center gap-1.5 px-4 py-2 border text-xs font-bold rounded-xl transition-colors ${
              calculating || experiment.status === "DRAFT"
                ? "bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed"
                : "bg-white border-gray-200 text-gray-700 hover:border-emerald-400 hover:text-emerald-700"
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            {calculating ? "Computing..." : "Compute Statistics"}
          </button>
        </div>
      </div>

      {/* Experiment Info Card */}
      <div className="bg-white border border-gray-200/60 rounded-xl p-6 space-y-5 shadow-sm">
        <div className="flex justify-between items-start gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-black text-gray-900 tracking-tight truncate">{experiment.name}</h1>
            <p className="text-xs text-gray-400 mt-1 font-mono">ID: {experiment.id}</p>
          </div>
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${
            experiment.status === "RUNNING" ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
            experiment.status === "CONCLUDED" ? "bg-teal-50 text-teal-800 border-teal-100" :
            experiment.status === "PAUSED" ? "bg-amber-50 text-amber-700 border-amber-100" :
            "bg-gray-50 text-gray-500 border-gray-200"
          }`}>
            {experiment.status === "RUNNING" && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />}
            {experiment.status}
          </span>
        </div>

        <div className="space-y-2">
          <p className="text-sm text-gray-600 font-normal">
            <span className="font-bold text-gray-800">Hypothesis: </span>
            {experiment.hypothesis}
          </p>
          {experiment.description && (
            <p className="text-sm text-gray-400 font-normal">{experiment.description}</p>
          )}
        </div>

        {/* Progress Bar */}
        <div className="border-t border-gray-100 pt-4 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-gray-500">Enrollment Progress</span>
              <span className="font-black text-gray-800">
                {totalAssigned.toLocaleString()} / {targetTotal.toLocaleString()} users ({Math.round(pctProgress)}%)
              </span>
            </div>
            <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${pctProgress}%` }} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-gray-400 font-medium">Daily Traffic Rate</p>
              <p className="font-black text-gray-900 text-base mt-0.5">{experiment.dailyTraffic.toLocaleString()}<span className="text-xs font-medium text-gray-500">/day</span></p>
            </div>
            <div>
              <p className="text-gray-400 font-medium">Expected Runway</p>
              <p className="font-black text-gray-900 text-base mt-0.5">{experiment.expectedRunwayDays}<span className="text-xs font-medium text-gray-500"> days</span></p>
            </div>
          </div>
        </div>
      </div>

      {/* Integrity Checks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-slide-up">
        {/* SRM Check Card */}
        <div className={`bg-white border border-gray-200/60 rounded-xl p-6 space-y-4 shadow-sm ${srmDetected ? "border-rose-200 bg-rose-50/10" : ""}`}>
          <div className="flex items-center gap-2">
            <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${srmDetected ? "bg-rose-100" : "bg-emerald-50"}`}>
              <ShieldAlert className={`h-4.5 w-4.5 ${srmDetected ? "text-rose-600" : "text-emerald-600"}`} />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">Sample Ratio Mismatch (SRM)</h3>
              <p className="text-xs text-gray-400">Randomization distribution integrity check</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Control Users", results?.controlUsers?.toLocaleString() || "—"],
              ["Treatment Users", results?.treatmentUsers?.toLocaleString() || "—"],
            ].map(([label, val]) => (
              <div key={label} className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3">
                <p className="text-xs text-gray-400 font-medium">{label}</p>
                <p className="text-xl font-black text-gray-900 mt-0.5">{val}</p>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center text-sm bg-gray-50 border border-gray-100 rounded-xl px-4 py-3">
            <span className="text-gray-500 font-medium">Chi-Square p-value</span>
            <span className={`font-black text-base ${srmDetected ? "text-rose-700" : "text-gray-900"}`}>
              {results?.srmPValue ? results.srmPValue.toFixed(6) : "N/A"}
            </span>
          </div>

          <div className={`rounded-xl p-3.5 flex items-start gap-2.5 text-xs border ${
            srmDetected
              ? "bg-rose-50 border-rose-100 text-rose-800"
              : "bg-emerald-50 border-emerald-100 text-emerald-800"
          }`}>
            {srmDetected
              ? <AlertOctagon className="h-4.5 w-4.5 shrink-0 text-rose-500 mt-0.5" />
              : <CheckCircle className="h-4.5 w-4.5 shrink-0 text-emerald-600 mt-0.5" />
            }
            <p className="font-semibold leading-relaxed">
              {srmDetected
                ? "⚠️ SRM Detected — Randomization split has failed standard goodness-of-fit testing. The results are mathematically compromised."
                : "✓ Split Checked — Randomization process has produced a standard, unbiased user distribution."
              }
            </p>
          </div>
        </div>

        {/* Guardrails Card */}
        <div className={`bg-white border border-gray-200/60 rounded-xl p-6 space-y-4 shadow-sm ${hasBreaches ? "border-amber-200 bg-amber-50/10" : ""}`}>
          <div className="flex items-center gap-2">
            <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${hasBreaches ? "bg-amber-100" : "bg-emerald-50"}`}>
              <AlertTriangle className={`h-4.5 w-4.5 ${hasBreaches ? "text-amber-600" : "text-emerald-600"}`} />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">Safety Guardrail Metrics</h3>
              <p className="text-xs text-gray-400">Automated secondary safety monitoring</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {guardrailMetrics.length === 0 ? (
              <p className="text-xs text-gray-400 py-2">No safety guardrails configured for this experiment.</p>
            ) : (
              guardrailMetrics.map((g, idx) => (
                <div key={idx} className={`flex justify-between items-center px-4 py-3 rounded-xl border ${
                  g.breached ? "bg-amber-50 border-amber-100" : "bg-gray-50/60 border-gray-100"
                }`}>
                  <div>
                    <p className="text-xs font-bold text-gray-800">{g.name}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      Limit: {g.thresholdOperator === "GREATER_THAN" ? ">" : "<"} {g.safetyThreshold}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-black ${g.breached ? "text-amber-700" : "text-gray-900"}`}>
                      {g.currentValue ? g.currentValue.toFixed(2) : "0.00"}
                    </p>
                    <span className={`inline-block mt-0.5 px-2 py-0.5 text-[9px] font-black rounded-full ${
                      g.breached ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-700"
                    }`}>
                      {g.breached ? "⚠️ BREACHED" : "✓ SAFE"}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {hasBreaches && (
            <div className="bg-amber-50 border border-amber-100 text-amber-800 rounded-xl p-3.5 flex items-start gap-2.5 text-xs">
              <AlertOctagon className="h-4.5 w-4.5 shrink-0 text-amber-500 mt-0.5" />
              <p className="font-semibold leading-relaxed">
                ⚠️ Safety Breach Alert — Latency or UX telemetry limits have been breached. Do not roll out Treatment variant without review.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Statistical Outcomes Visualizer */}
      {hasResults ? (
        <div className="bg-white border border-gray-200/60 rounded-xl p-6 space-y-6 shadow-sm">
          <div className="border-b border-gray-100 pb-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Award className="h-4.5 w-4.5 text-emerald-600" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">Statistical Outcomes</h2>
                <p className="text-xs text-gray-400">Primary metric variance analysis under null hypothesis</p>
              </div>
            </div>

            {/* Toggle CUPED */}
            {showCuped && (
              <div className="flex bg-gray-100 rounded-xl p-1 gap-0.5">
                <button
                  onClick={() => setCiView("raw")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    ciView === "raw" ? "bg-white text-gray-900 shadow-xs" : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  Raw Stats
                </button>
                <button
                  onClick={() => setCiView("cuped")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    ciView === "cuped" ? "bg-white text-emerald-700 shadow-xs" : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  CUPED Adjusted
                </button>
              </div>
            )}
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-gray-50 border border-gray-100 rounded-xl p-5">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{experiment.primaryMetric} Lift</p>
              <div className="flex items-center gap-2 mt-2">
                {results?.lift && results.lift >= 0
                  ? <TrendingUp className="h-5 w-5 text-emerald-600" />
                  : <TrendingDown className="h-5 w-5 text-rose-600" />
                }
                <p className={`text-3xl font-black ${results?.lift && results.lift >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                  {results?.liftPercent ? `${results.liftPercent >= 0 ? "+" : ""}${results.liftPercent.toFixed(2)}%` : "0.00%"}
                </p>
              </div>
              <p className="text-[11px] text-gray-400 mt-2">Relative delta: Control vs Treatment</p>
            </div>

            <div className={`border rounded-xl p-5 ${isSig ? "bg-emerald-50 border-emerald-100" : "bg-gray-50 border-gray-100"}`}>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                P-Value {ciView === "cuped" ? "(CUPED)" : "(Standard)"}
              </p>
              <p className={`text-3xl font-black mt-2 ${isSig ? "text-emerald-800" : "text-gray-600"}`}>
                {pVal ? pVal.toFixed(6) : "0.000000"}
              </p>
              <span className={`inline-flex items-center gap-1 mt-2 px-2.5 py-1 text-[10px] font-black rounded-full ${
                isSig ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-500"
              }`}>
                {isSig ? "✓ Statistically Significant" : "✗ Inconclusive (p ≥ α)"}
              </span>
            </div>

            <div className="bg-gray-50 border border-gray-100 rounded-xl p-5">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">95% Confidence Interval</p>
              <p className="text-lg font-black text-gray-900 mt-2 font-mono">
                [{ciStart ? ciStart.toFixed(4) : "0.0000"}, {ciEnd ? ciEnd.toFixed(4) : "0.0000"}]
              </p>
              <p className="text-[11px] text-gray-400 mt-2">Absolute rate difference bounds</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm font-normal">
            <div className="bg-gray-50 border border-gray-100 rounded-xl px-5 py-4">
              <p className="text-xs text-gray-400 font-medium">Control Mean / Rate</p>
              <p className="text-2xl font-black text-gray-800 mt-1">{controlVal ? controlVal.toFixed(4) : "0.0000"}</p>
            </div>
            <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl px-5 py-4">
              <p className="text-xs text-gray-400 font-medium">Treatment Mean / Rate</p>
              <p className="text-2xl font-black text-emerald-800 mt-1">{treatmentVal ? treatmentVal.toFixed(4) : "0.0000"}</p>
            </div>
          </div>

          {/* recharts charts wrapper with isMounted guard for Next.js SSR */}
          {isMounted && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              {/* CI comparison bar chart */}
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-5 space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-gray-800">Relative Metric Means</h4>
                  <p className="text-xs text-gray-400 mt-0.5">Control vs Treatment conversion values</p>
                </div>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={getCiData()} margin={{ top: 16, right: 20, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
                      <Tooltip content={<LightTooltip />} />
                      <Bar dataKey="val" radius={[6, 6, 0, 0]}>
                        {getCiData().map((_, i) => (
                          <Cell key={i} fill={BAR_COLORS[i] || "#6ee7b7"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* O'Brien Fleming sequential bounds */}
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-5 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-sm font-bold text-gray-800">O'Brien-Fleming Boundary Monitoring</h4>
                    <p className="text-xs text-gray-400 mt-0.5">Alpha-spending sequential bounds check</p>
                  </div>
                  <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 text-[9px] font-black rounded-full">
                    OBF CHECK
                  </span>
                </div>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={getSequentialData()} margin={{ top: 10, right: 20, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                      <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
                      <Tooltip content={<LightTooltip />} />
                      <ReferenceLine y={0} stroke="#e2e8f0" strokeWidth={1.5} />
                      <Line type="monotone" dataKey="boundary" name="OBF Boundary (+)" stroke="#f59e0b" strokeWidth={1.5} dot={{ r: 3, fill: "#f59e0b" }} strokeDasharray="5 3" />
                      <Line type="monotone" dataKey="negativeBoundary" name="OBF Boundary (−)" stroke="#f59e0b" strokeWidth={1.5} dot={{ r: 3, fill: "#f59e0b" }} strokeDasharray="5 3" />
                      <Line type="monotone" dataKey="z" name="Z-Score Cumulative" stroke="#059669" strokeWidth={2.5} dot={{ r: 4, fill: "#059669" }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[10px] text-gray-400 leading-relaxed font-normal">
                  If the cumulative Z-score (green) crosses the boundaries (orange), the experiment is candidates for early stopping.
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-gray-200/60 rounded-xl p-12 text-center flex flex-col items-center justify-center gap-4 shadow-sm">
          <div className="h-16 w-16 rounded-2xl bg-gray-50 flex items-center justify-center">
            <Activity className="h-8 w-8 text-gray-300" />
          </div>
          <div>
            <p className="font-bold text-gray-700">No Statistics Computed Yet</p>
            <p className="text-sm text-gray-400 mt-1 max-w-sm font-normal">
              Compute Statistics above to aggregate raw event queries or transition the experiment to CONCLUDED.
            </p>
          </div>
        </div>
      )}

      {/* Stakeholder Memo block */}
      {hasResults && (
        <div className="bg-white border border-gray-200/60 rounded-xl p-6 space-y-5 shadow-sm">
          <div className="border-b border-gray-100 pb-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-violet-50 flex items-center justify-center">
                <FileText className="h-4.5 w-4.5 text-violet-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">AI Decision Memo</h3>
                <p className="text-xs text-gray-400">Stakeholder executive summary generated automatically</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                experiment.memoSource === "GEMINI"
                  ? "bg-violet-50 text-violet-700 border-violet-200"
                  : "bg-gray-50 text-gray-500 border-gray-200"
              }`}>
                {experiment.memoSource || "SIMULATED"} AI
              </span>

              {hasBreaches && (
                <button
                  onClick={handleExplainAnomaly}
                  disabled={explainingAnomaly}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-all ${
                    explainingAnomaly
                      ? "bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed"
                      : "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100 shadow-2xs"
                  }`}
                >
                  <Cpu className="h-3.5 w-3.5" />
                  {explainingAnomaly ? "Analyzing Anomaly..." : "Explain Latency Anomaly"}
                </button>
              )}
            </div>
          </div>

          <div className="bg-gradient-to-br from-gray-50 to-white border border-gray-100 rounded-xl p-6 min-h-[120px]">
            {experiment.decisionMemo ? (
              <Markdown text={experiment.decisionMemo} />
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-gray-400 gap-2">
                <FileText className="h-8 w-8 text-gray-200" />
                <p className="text-sm font-normal">No decision memo available. Conclude the test or calculate results to trigger generative memo synthesis.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
