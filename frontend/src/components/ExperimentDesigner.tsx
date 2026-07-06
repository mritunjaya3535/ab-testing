"use client";
import React, { useState, useEffect } from "react";
import { ArrowLeft, BarChart2, Plus, Trash2, Calculator, CheckCircle, XCircle, AlertCircle } from "lucide-react";

interface GuardrailInput {
  name: string;
  metricType: "CONVERSION" | "CONTINUOUS";
  safetyThreshold: number;
  thresholdOperator: "GREATER_THAN" | "LESS_THAN";
}

interface ExperimentDesignerProps {
  onBack: () => void;
  onSaveSuccess: () => void;
  backendUrl: string;
}

export default function ExperimentDesigner({ onBack, onSaveSuccess, backendUrl }: ExperimentDesignerProps) {
  const [name, setName] = useState("");
  const [hypothesis, setHypothesis] = useState("");
  const [description, setDescription] = useState("");
  const [primaryMetric, setPrimaryMetric] = useState("checkout_conversion");
  const [primaryMetricType, setPrimaryMetricType] = useState<"CONVERSION" | "CONTINUOUS">("CONVERSION");

  const [baselineRate, setBaselineRate] = useState(0.12);
  const [mde, setMde] = useState(0.03);
  const [power, setPower] = useState(0.80);
  const [alpha, setAlpha] = useState(0.05);
  const [dailyTraffic, setDailyTraffic] = useState(1000);
  const [trafficAllocation, setTrafficAllocation] = useState(100);
  const [controlSplit, setControlSplit] = useState(50);

  const [guardrails, setGuardrails] = useState<GuardrailInput[]>([
    { name: "checkout_latency", metricType: "CONTINUOUS", safetyThreshold: 450.0, thresholdOperator: "GREATER_THAN" }
  ]);

  const [reqSampleSize, setReqSampleSize] = useState(0);
  const [runwayDays, setRunwayDays] = useState(0);
  const [isUnderpowered, setIsUnderpowered] = useState(false);
  const [validationError, setValidationError] = useState("");

  const getZAlpha = (a: number) => {
    if (a === 0.01) return 2.576;
    if (a === 0.05) return 1.960;
    if (a === 0.10) return 1.645;
    return 1.960;
  };

  const getZBeta = (p: number) => {
    if (p === 0.80) return 0.842;
    if (p === 0.90) return 1.282;
    if (p === 0.95) return 1.645;
    return 0.842;
  };

  useEffect(() => {
    if (mde <= 0 || baselineRate <= 0 || baselineRate >= 1) {
      setReqSampleSize(0);
      setRunwayDays(0);
      return;
    }
    const zAlpha = getZAlpha(alpha);
    const zBeta = getZBeta(power);
    const p1 = baselineRate;
    const p2 = baselineRate + mde;
    const numerator = Math.pow(zAlpha + zBeta, 2) * (p1 * (1.0 - p1) + p2 * (1.0 - p2));
    const denominator = Math.pow(mde, 2);
    const sampleSize = Math.ceil(numerator / denominator);
    const total = sampleSize * 2;
    const runway = Math.ceil(total / dailyTraffic);
    setReqSampleSize(sampleSize);
    setRunwayDays(runway);
    setIsUnderpowered(runway > 90);
  }, [baselineRate, mde, power, alpha, dailyTraffic]);

  const addGuardrail = () => {
    setGuardrails([
      ...guardrails,
      { name: "", metricType: "CONVERSION", safetyThreshold: 0, thresholdOperator: "GREATER_THAN" }
    ]);
  };

  const removeGuardrail = (index: number) => {
    setGuardrails(guardrails.filter((_, idx) => idx !== index));
  };

  const updateGuardrail = (index: number, field: keyof GuardrailInput, value: any) => {
    const updated = [...guardrails];
    // @ts-ignore
    updated[index][field] = value;
    setGuardrails(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    if (isUnderpowered) {
      setValidationError("Runway exceeds 90-day power limit. Increase MDE or daily traffic volume.");
      return;
    }

    const payload = {
      name,
      hypothesis,
      description,
      primaryMetric,
      primaryMetricType,
      baselineRate: parseFloat(baselineRate.toString()),
      mde: parseFloat(mde.toString()),
      power: parseFloat(power.toString()),
      alpha: parseFloat(alpha.toString()),
      dailyTraffic: parseInt(dailyTraffic.toString()),
      trafficAllocation: parseFloat(trafficAllocation.toString()),
      controlSplit: parseFloat(controlSplit.toString()),
      guardrailMetrics: guardrails.map(g => ({
        ...g,
        safetyThreshold: parseFloat(g.safetyThreshold.toString())
      }))
    };

    try {
      const res = await fetch(`${backendUrl}/api/experiments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        onSaveSuccess();
      } else {
        const errorData = await res.json();
        setValidationError(errorData.reason || errorData.message || "Failed to create experiment.");
      }
    } catch (err) {
      setValidationError("Failed to connect to backend. Make sure Spring Boot is running.");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-gray-800">
      {/* Header */}
      <div className="flex items-start gap-4">
        <button
          onClick={onBack}
          className="h-9 w-9 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-500 hover:border-emerald-400 hover:text-emerald-600 transition-all shadow-xs mt-0.5"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-0.5">New Experiment</p>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Pre-Registration Setup</h1>
          <p className="text-gray-500 mt-0.5 text-sm">Configure parameters and run power checks before launching.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Config Forms */}
        <div className="lg:col-span-2 space-y-5">
          {/* General Configuration Card */}
          <div className="bg-white border border-gray-200/60 rounded-xl p-6 space-y-5 shadow-sm">
            <div className="border-b border-gray-100 pb-3.5 flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                <BarChart2 className="h-4 w-4 text-emerald-600" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">General Configuration</h2>
                <p className="text-xs text-gray-400">Define what you're testing and why.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Experiment Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Checkout Sticky CTA Optimization"
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Hypothesis *</label>
                <input
                  type="text"
                  required
                  value={hypothesis}
                  onChange={e => setHypothesis(e.target.value)}
                  placeholder="If we [change], then [metric] will improve because..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Description</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Describe variants and variant distribution criteria..."
                  rows={3}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Primary Metric Name *</label>
                  <input
                    type="text"
                    required
                    value={primaryMetric}
                    onChange={e => setPrimaryMetric(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Metric Type</label>
                  <select
                    value={primaryMetricType}
                    onChange={e => setPrimaryMetricType(e.target.value as any)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all text-sm cursor-pointer"
                  >
                    <option value="CONVERSION">CONVERSION — Binary (0/1)</option>
                    <option value="CONTINUOUS">CONTINUOUS — Revenue, Latency</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Guardrails Card */}
          <div className="bg-white border border-gray-200/60 rounded-xl p-6 space-y-4 shadow-sm">
            <div className="border-b border-gray-100 pb-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-amber-50 flex items-center justify-center">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900">Safety Guardrail Metrics</h2>
                  <p className="text-xs text-gray-400">Monitor secondary metrics that must not degrade.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={addGuardrail}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-600 font-bold rounded-lg transition-colors shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>

            {guardrails.length === 0 ? (
              <p className="text-sm text-gray-400 py-2">No guardrail metrics. Click "Add" to configure safety limits.</p>
            ) : (
              <div className="space-y-3">
                {guardrails.map((g, idx) => (
                  <div key={idx} className="flex flex-col md:flex-row gap-3 items-end bg-gray-50/60 p-4 rounded-xl border border-gray-100 shadow-3xs">
                    <div className="flex-1 space-y-1.5">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Metric Name</label>
                      <input
                        type="text"
                        required
                        value={g.name}
                        placeholder="e.g. checkout_latency"
                        onChange={e => updateGuardrail(idx, "name", e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      />
                    </div>
                    <div className="w-full md:w-36 space-y-1.5">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Type</label>
                      <select
                        value={g.metricType}
                        onChange={e => updateGuardrail(idx, "metricType", e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
                      >
                        <option value="CONVERSION">CONVERSION</option>
                        <option value="CONTINUOUS">CONTINUOUS</option>
                      </select>
                    </div>
                    <div className="w-full md:w-36 space-y-1.5">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Operator</label>
                      <select
                        value={g.thresholdOperator}
                        onChange={e => updateGuardrail(idx, "thresholdOperator", e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
                      >
                        <option value="GREATER_THAN">Greater Than</option>
                        <option value="LESS_THAN">Less Than</option>
                      </select>
                    </div>
                    <div className="w-full md:w-28 space-y-1.5">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Threshold</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={g.safetyThreshold}
                        onChange={e => updateGuardrail(idx, "safetyThreshold", e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-900 text-xs focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeGuardrail(idx)}
                      className="h-9 w-9 flex items-center justify-center bg-rose-50 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-100 rounded-xl transition-all shrink-0 shadow-3xs"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Power Calculator */}
        <div className="space-y-5">
          <div className="bg-white border border-gray-200/60 rounded-xl p-6 space-y-5 shadow-sm sticky top-24">
            <div className="border-b border-gray-100 pb-3.5 flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-blue-50 flex items-center justify-center">
                <Calculator className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">Power Calculator</h2>
                <p className="text-xs text-gray-400">Pre-registration runway check.</p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-gray-500 uppercase tracking-wider">Baseline Rate / Mean</label>
                <input
                  type="number"
                  step="any"
                  value={baselineRate}
                  onChange={e => setBaselineRate(parseFloat(e.target.value) || 0)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-gray-500 uppercase tracking-wider">Min. Detectable Effect (MDE)</label>
                <input
                  type="number"
                  step="any"
                  value={mde}
                  onChange={e => setMde(parseFloat(e.target.value) || 0)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-500 uppercase tracking-wider">α (Significance)</label>
                  <select
                    value={alpha}
                    onChange={e => setAlpha(parseFloat(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-2 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="0.01">0.01 — 1%</option>
                    <option value="0.05">0.05 — 5%</option>
                    <option value="0.10">0.10 — 10%</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-500 uppercase tracking-wider">Power (1-β)</label>
                  <select
                    value={power}
                    onChange={e => setPower(parseFloat(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-2 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="0.80">0.80 — 80%</option>
                    <option value="0.90">0.90 — 90%</option>
                    <option value="0.95">0.95 — 95%</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-gray-500 uppercase tracking-wider">Daily Traffic (Users)</label>
                <input
                  type="number"
                  value={dailyTraffic}
                  onChange={e => setDailyTraffic(parseInt(e.target.value) || 0)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Calculations Result */}
            <div className="border-t border-gray-100 pt-4 space-y-2.5 text-xs text-gray-700">
              <div className="flex justify-between items-center">
                <span>Sample size / variant</span>
                <span className="font-black text-gray-900">{reqSampleSize.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Total sample target</span>
                <span className="font-black text-gray-900">{(reqSampleSize * 2).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Estimated runway</span>
                <span className={`text-sm font-black ${isUnderpowered ? "text-rose-600" : "text-emerald-700"}`}>
                  {runwayDays} days
                </span>
              </div>

              {/* Runway visual bar check */}
              <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full rounded-full transition-all ${
                    isUnderpowered ? "bg-rose-500 animate-pulse" : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min(100, (runwayDays / 90) * 100)}%` }}
                />
              </div>
              <div className="text-[10px] text-gray-400 text-right">
                {Math.min(100, Math.round((runwayDays / 90) * 100))}% of 90-day limit
              </div>

              {/* Status Indicator box */}
              <div className={`rounded-xl p-3.5 flex items-start gap-2.5 border mt-2 ${
                isUnderpowered
                  ? "bg-rose-50 border-rose-100 text-rose-800"
                  : "bg-emerald-50 border-emerald-100 text-emerald-800"
              }`}>
                {isUnderpowered
                  ? <XCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                  : <CheckCircle className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                }
                <div>
                  <p className="font-bold">
                    {isUnderpowered ? "Blocked: Plan Underpowered" : "Powered & Ready"}
                  </p>
                  <p className="opacity-90 mt-0.5 leading-relaxed">
                    {isUnderpowered
                      ? `Required runway (${runwayDays} days) exceeds the 90-day launch threshold. Please adjust parameters.`
                      : `Estimated runway of ${runwayDays} days is within the 90-day policy limit.`
                    }
                  </p>
                </div>
              </div>
            </div>

            {/* Submission / block indicator error */}
            {validationError && (
              <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold rounded-xl flex gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                <span>{validationError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isUnderpowered}
              className={`w-full py-3 text-sm font-bold rounded-xl transition-all shadow-sm ${
                isUnderpowered
                  ? "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white hover:scale-[1.01]"
              }`}
            >
              {isUnderpowered ? "Resolve Runway Mismatch First" : "Launch Pre-Registered Experiment"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
