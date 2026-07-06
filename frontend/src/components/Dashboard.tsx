"use client";
import React, { useState, useEffect } from "react";
import { Play, CheckCircle, AlertTriangle, Info, Bell, Trash2, Activity, ArrowUpRight, Clock } from "lucide-react";

interface Experiment {
  id: string;
  name: string;
  hypothesis: string;
  description: string;
  status: "DRAFT" | "RUNNING" | "PAUSED" | "CONCLUDED";
  primaryMetric: string;
  primaryMetricType: "CONVERSION" | "CONTINUOUS";
  controlSplit: number;
  requiredSampleSize: number;
  dailyTraffic: number;
  expectedRunwayDays: number;
  results?: {
    controlUsers: number;
    treatmentUsers: number;
    srmPValue: number;
    srmDetected: boolean;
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

interface Alert {
  id: string;
  experimentId: string;
  experimentName: string;
  type: string;
  message: string;
  timestamp: string;
}

interface DashboardProps {
  onViewExperiment: (id: string) => void;
  onNavigateToCreate: () => void;
  backendUrl: string;
}

export default function Dashboard({ onViewExperiment, onNavigateToCreate, backendUrl }: DashboardProps) {
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const expRes = await fetch(`${backendUrl}/api/experiments`);
      if (expRes.ok) {
        setExperiments(await expRes.json());
      }

      const alertRes = await fetch(`${backendUrl}/api/reports/alerts`);
      if (alertRes.ok) {
        setAlerts(await alertRes.json());
      }
    } catch (e) {
      console.error("Error fetching dashboard data", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 10000);
    return () => clearInterval(interval);
  }, [backendUrl]);

  const clearAlerts = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/reports/alerts/clear`, { method: "POST" });
      if (res.ok) setAlerts([]);
    } catch (e) {
      console.error(e);
    }
  };

  const runningCount = experiments.filter((e) => e.status === "RUNNING").length;
  const draftCount = experiments.filter((e) => e.status === "DRAFT").length;
  const concludedCount = experiments.filter((e) => e.status === "CONCLUDED").length;
  const srmCount = experiments.filter((e) => e.results?.srmDetected).length;
  const breachCount = experiments.filter((e) => e.guardrailMetrics?.some((g) => g.breached)).length;

  const STATS = [
    {
      label: "Running Tests",
      value: runningCount,
      icon: Activity,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      accent: "border-l-emerald-500",
      trend: "Live",
    },
    {
      label: "Concluded",
      value: concludedCount,
      icon: CheckCircle,
      iconBg: "bg-teal-50",
      iconColor: "text-teal-600",
      accent: "border-l-teal-400",
      trend: "Completed",
    },
    {
      label: "SRM Detected",
      value: srmCount,
      icon: AlertTriangle,
      iconBg: srmCount > 0 ? "bg-rose-50" : "bg-gray-50",
      iconColor: srmCount > 0 ? "text-rose-600" : "text-gray-400",
      accent: srmCount > 0 ? "border-l-rose-500" : "border-l-gray-200",
      trend: srmCount > 0 ? "⚠️ Review" : "Nominal",
    },
    {
      label: "Guardrail Breaches",
      value: breachCount,
      icon: AlertTriangle,
      iconBg: breachCount > 0 ? "bg-amber-50" : "bg-gray-50",
      iconColor: breachCount > 0 ? "text-amber-600" : "text-gray-400",
      accent: breachCount > 0 ? "border-l-amber-500" : "border-l-gray-200",
      trend: breachCount > 0 ? "⚠️ Alerts" : "Clear",
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in text-gray-800">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-1">Experimentation Hub</p>
          <h1 className="text-2xl font-black tracking-tight text-gray-900">Product Experiments</h1>
          <p className="text-gray-500 mt-1 text-sm">Design, monitor, and analyze statistically rigorous product experiments.</p>
        </div>
        <button
          onClick={onNavigateToCreate}
          className="bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2.5 text-sm font-semibold rounded-xl flex items-center gap-1.5 transition-all duration-200 shadow-sm hover:scale-[1.01]"
        >
          <span className="text-white text-lg leading-none">+</span>
          New Experiment
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {STATS.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className={`bg-white border border-gray-200/60 rounded-xl p-5 shadow-sm border-l-4 ${stat.accent} transition-all duration-200 hover:-translate-y-0.5`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{stat.label}</p>
                  <p className={`text-4xl font-black mt-2 tracking-tight ${
                    (stat.label === "SRM Detected" && srmCount > 0) ? "text-rose-600" :
                    (stat.label === "Guardrail Breaches" && breachCount > 0) ? "text-amber-600" :
                    "text-gray-900"
                  }`}>
                    {stat.value}
                  </p>
                </div>
                <div className={`h-10 w-10 rounded-xl ${stat.iconBg} flex items-center justify-center`}>
                  <Icon className={`h-5 w-5 ${stat.iconColor}`} />
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between items-center text-xs">
                <span className={`font-semibold ${
                  (stat.label === "SRM Detected" && srmCount > 0) ? "text-rose-500" :
                  (stat.label === "Guardrail Breaches" && breachCount > 0) ? "text-amber-500" :
                  "text-gray-400"
                }`}>{stat.trend}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Alerts Tray */}
      {alerts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-5 rounded-xl space-y-3 animate-slide-up shadow-sm">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2 text-amber-800">
              <Bell className="h-4.5 w-4.5 text-amber-500 animate-pulse" />
              <h2 className="text-sm font-bold">Active Experimentation Alerts ({alerts.length})</h2>
            </div>
            <button
              onClick={clearAlerts}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold rounded-lg transition-colors shadow-xs"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear All
            </button>
          </div>
          <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
            {alerts.map((alert) => (
              <div key={alert.id} className="flex items-start gap-3 text-sm bg-white p-3.5 rounded-xl border border-amber-100 shadow-3xs">
                <span className={`mt-0.5 px-2 py-0.5 text-[9px] font-black rounded-full border ${
                  alert.type === "SRM_DETECTED" ? "bg-rose-50 text-rose-700 border-rose-100" :
                  "bg-amber-50 text-amber-700 border-amber-100"
                }`}>
                  {alert.type.replace(/_/g, " ")}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 text-xs">{alert.experimentName}</p>
                  <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">{alert.message}</p>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-gray-400 whitespace-nowrap">
                  <Clock className="h-3 w-3" />
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Experiments Table */}
      <div className="bg-white border border-gray-200/60 rounded-xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">All Experiments</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {runningCount} running · {draftCount} draft · {concludedCount} concluded
            </p>
          </div>
          <span className="text-xs bg-gray-100 text-gray-500 font-bold px-2.5 py-1 rounded-full">
            {experiments.length} total
          </span>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center">
            <div className="flex flex-col items-center gap-3 text-gray-400">
              <Activity className="h-8 w-8 animate-pulse text-emerald-500" />
              <p className="text-sm font-semibold">Loading experiments...</p>
            </div>
          </div>
        ) : experiments.length === 0 ? (
          <div className="px-6 py-20 text-center flex flex-col items-center justify-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-emerald-50 flex items-center justify-center">
              <Info className="h-8 w-8 text-emerald-300" />
            </div>
            <div>
              <p className="font-semibold text-gray-700">No experiments yet</p>
              <p className="text-sm text-gray-400 mt-1">Create your first experiment or run the case study simulation.</p>
            </div>
            <button
              onClick={onNavigateToCreate}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold rounded-xl shadow-sm transition-all"
            >
              Create First Experiment
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase bg-gray-50/50">
                  <th className="py-3.5 px-6">Experiment</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Primary Metric</th>
                  <th className="py-3.5 px-6">Traffic Split</th>
                  <th className="py-3.5 px-6">Progress</th>
                  <th className="py-3.5 px-6">Health</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                {experiments.map((exp) => {
                  const assigned = exp.results ? (exp.results.controlUsers + exp.results.treatmentUsers) : 0;
                  const required = exp.requiredSampleSize ? (exp.requiredSampleSize * 2) : 0;
                  const progress = required > 0 ? Math.min(100, (assigned / required) * 100) : 0;

                  const hasSRM = exp.results?.srmDetected;
                  const hasBreach = exp.guardrailMetrics?.some((g) => g.breached);

                  return (
                    <tr
                      key={exp.id}
                      className="hover:bg-gray-50/50 transition-colors group cursor-pointer"
                      onClick={() => onViewExperiment(exp.id)}
                    >
                      <td className="py-4 px-6 max-w-xs">
                        <div className="font-semibold text-gray-900 truncate group-hover:text-emerald-700 transition-colors">
                          {exp.name}
                        </div>
                        <div className="text-xs text-gray-400 truncate mt-0.5">{exp.hypothesis}</div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-full border ${
                          exp.status === "RUNNING" ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
                          exp.status === "CONCLUDED" ? "bg-teal-50 text-teal-800 border-teal-100" :
                          exp.status === "PAUSED" ? "bg-amber-50 text-amber-700 border-amber-100" :
                          "bg-gray-50 text-gray-500 border-gray-200"
                        }`}>
                          {exp.status === "RUNNING" && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                          {exp.status}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-medium text-gray-800 text-xs">{exp.primaryMetric}</div>
                        <div className="text-[10px] text-gray-400 mt-0.5 uppercase">{exp.primaryMetricType}</div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-mono text-xs text-gray-700 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded-md">
                          {exp.controlSplit}% / {100 - exp.controlSplit}%
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2 min-w-[100px]">
                          <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                            <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${progress}%` }} />
                          </div>
                          <span className="text-[10px] text-gray-400 font-semibold whitespace-nowrap">
                            {Math.round(progress)}%
                          </span>
                        </div>
                        <div className="text-[10px] text-gray-400 mt-1">
                          {assigned.toLocaleString()} / {required.toLocaleString()} users
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex flex-wrap gap-1.5">
                          {hasSRM && (
                            <span className="px-2 py-0.5 bg-rose-50 border border-rose-100 text-rose-700 text-[10px] font-bold rounded">
                              ⚠️ SRM
                            </span>
                          )}
                          {hasBreach && (
                            <span className="px-2 py-0.5 bg-amber-50 border border-amber-100 text-amber-700 text-[10px] font-bold rounded">
                              ⚠️ Guardrail
                            </span>
                          )}
                          {!hasSRM && !hasBreach && (
                            <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-bold rounded">
                              ✓ Healthy
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewExperiment(exp.id);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-emerald-600 hover:border-emerald-600 hover:text-white border border-gray-200 text-gray-700 font-bold text-xs rounded-lg transition-all duration-200 shadow-sm"
                        >
                          Analyze <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
