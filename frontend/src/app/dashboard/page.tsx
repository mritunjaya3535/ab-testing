"use client";
import React, { useState, useEffect, JSX } from "react";
import {
  LayoutGrid, PlusCircle, Inbox, ClipboardList, Users, Activity,
  ChevronDown, Beaker, FlaskConical, AlertTriangle, ShieldCheck, CheckCircle, LogOut
} from "lucide-react";
import Dashboard from "@/components/Dashboard";
import ExperimentDesigner from "@/components/ExperimentDesigner";
import ExperimentDetail from "@/components/ExperimentDetail";
import EventIngestor from "@/components/EventIngestor";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";

const BACKEND_URL = "http://localhost:8081";

interface User {
  id: string;
  username: string;
  role: string;
}

interface AuditRecord {
  experimentId: string;
  experimentName: string;
  controlCount: number;
  treatmentCount: number;
  calculatedAt: string;
  srmPValue: number;
  srmDetected: boolean;
}

export default function DashboardRoute(): JSX.Element {
  const { logout } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"dashboard" | "create" | "detail" | "ingestion" | "audit">("dashboard");
  const [selectedExpId, setSelectedExpId] = useState<string | null>(null);

  // RBAC Mock Settings
  const [userRole, setUserRole] = useState("OWNER");
  const [username, setUsername] = useState("owner_alice");
  const [systemUsers, setSystemUsers] = useState<User[]>([]);

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditRecord[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Fetch users on startup
  useEffect(() => {
    fetch(`${BACKEND_URL}/api/auth/users`)
      .then(res => res.json())
      .then(data => {
        setSystemUsers(data);
        const current = data.find((u: User) => u.username === username);
        if (current) setUserRole(current.role);
      })
      .catch(e => {
        console.error("Error fetching system users: ", e);
        // Fallback mock users if backend is starting up
        setSystemUsers([
          { id: "1", username: "admin", role: "ADMIN" },
          { id: "2", username: "owner_alice", role: "OWNER" },
          { id: "3", username: "viewer_bob", role: "VIEWER" }
        ]);
      });
  }, [username]);

  const handleUserChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sel = e.target.value;
    setUsername(sel);
    const current = systemUsers.find(u => u.username === sel);
    if (current) setUserRole(current.role);
  };

  const navigateToDetail = (id: string) => {
    setSelectedExpId(id);
    setActiveTab("detail");
  };

  const fetchAuditLogs = async () => {
    setAuditLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/experiments`);
      if (res.ok) {
        const experiments = await res.json();
        const logs: AuditRecord[] = [];
        for (const exp of experiments) {
          if (exp.results) {
            logs.push({
              experimentId: exp.id,
              experimentName: exp.name,
              controlCount: exp.results.controlUsers,
              treatmentCount: exp.results.treatmentUsers,
              calculatedAt: exp.results.calculatedAt || new Date().toISOString(),
              srmPValue: exp.results.srmPValue,
              srmDetected: exp.results.srmDetected
            });
          }
        }
        setAuditLogs(logs);
      }
    } catch (e) {
      console.error("Error fetching audit logs:", e);
    } finally {
      setAuditLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "audit") fetchAuditLogs();
  }, [activeTab]);

  const handleNavClick = (tab: "dashboard" | "create" | "ingestion" | "audit") => {
    if (tab === "create" && userRole === "VIEWER") {
      alert("Access Denied: Viewers cannot register new experiments.");
      return;
    }
    setActiveTab(tab);
    if (tab !== "audit") setSelectedExpId(null);
  };

  return (
    <>
      <Header />
      <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased flex flex-col pt-16">

        {/* ── Sub Navigation Header ── */}
        <div className="bg-white border-b border-gray-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.02)] sticky top-16 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row justify-between items-center gap-4">

            {/* Navigation Tabs */}
            <div className="flex bg-gray-100/80 rounded-xl p-1 gap-1 w-full sm:w-auto overflow-x-auto">
              {[
                { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
                { id: "create", label: "New Experiment", icon: PlusCircle },
                { id: "ingestion", label: "Data Ingestion", icon: Inbox },
                { id: "audit", label: "Audit Trail", icon: ClipboardList }
              ].map(tab => {
                const Icon = tab.icon;
                const active = activeTab === tab.id || (tab.id === "dashboard" && activeTab === "detail");
                const disabled = tab.id === "create" && userRole === "VIEWER";

                return (
                  <button
                    key={tab.id}
                    onClick={() => handleNavClick(tab.id as any)}
                    disabled={disabled}
                    className={`
                      flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 whitespace-nowrap
                      ${active
                        ? "bg-white text-emerald-800 shadow-xs border border-gray-200/40"
                        : "text-gray-500 hover:text-emerald-800 hover:bg-white/50"
                      }
                      ${disabled ? "opacity-45 cursor-not-allowed" : ""}
                    `}
                  >
                    <Icon className={`h-3.5 w-3.5 ${active ? "text-emerald-600" : ""}`} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* User selector & context status */}
            <div className="flex items-center gap-4 w-full sm:w-auto justify-end">
              <div className="hidden lg:flex items-center gap-3.5 text-[10px] font-bold">
                <span className="flex items-center gap-1.5 text-gray-500">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Mongo: Active
                </span>
                <span className="flex items-center gap-1.5 text-gray-500">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  API: port 8081
                </span>
              </div>

              <div className="h-4 w-px bg-gray-200 hidden lg:block" />

              {/* Selector */}
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0 border border-emerald-100">
                  <Users className="h-3.5 w-3.5 text-emerald-600" />
                </div>
                <div className="relative">
                  <select
                    value={username}
                    onChange={handleUserChange}
                    className="appearance-none bg-white border border-gray-200 hover:border-emerald-300 text-gray-800 text-xs font-bold rounded-lg pl-2.5 pr-7 py-1.5 cursor-pointer outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-3xs"
                  >
                    {systemUsers.map(u => (
                      <option key={u.id} value={u.username}>{u.username} ({u.role})</option>
                    ))}
                  </select>
                  <ChevronDown className="h-3.5 w-3.5 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border ${userRole === "OWNER" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                  userRole === "ADMIN" ? "bg-teal-50 text-teal-700 border-teal-200" :
                    "bg-gray-50 text-gray-500 border-gray-200"
                }`}>
                {userRole}
              </span>

              <button
                onClick={() => {
                  logout();
                  router.replace("/login");
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-800 transition-all border border-rose-200/50 cursor-pointer shadow-3xs"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>

          </div>
        </div>

        {/* ── Main Panel Content Container ── */}
        <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">

          {activeTab === "dashboard" && (
            <Dashboard
              onViewExperiment={navigateToDetail}
              onNavigateToCreate={() => setActiveTab("create")}
              backendUrl={BACKEND_URL}
            />
          )}

          {activeTab === "create" && (
            <ExperimentDesigner
              onBack={() => setActiveTab("dashboard")}
              onSaveSuccess={() => setActiveTab("dashboard")}
              backendUrl={BACKEND_URL}
            />
          )}

          {activeTab === "detail" && selectedExpId && (
            <ExperimentDetail
              experimentId={selectedExpId}
              onBack={() => {
                setActiveTab("dashboard");
                setSelectedExpId(null);
              }}
              backendUrl={BACKEND_URL}
            />
          )}

          {activeTab === "ingestion" && (
            <EventIngestor
              backendUrl={BACKEND_URL}
              onSimulationComplete={navigateToDetail}
            />
          )}

          {activeTab === "audit" && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h1 className="text-2xl font-black text-gray-900 tracking-tight">Assignment Audit Trail</h1>
                <p className="text-gray-500 mt-0.5 text-sm">Real-time log of hashing allocations and Chi-Square SRM verification audits.</p>
              </div>

              <div className="bg-white border border-gray-200/60 rounded-xl overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-gray-900">Allocation Logs</h3>
                  <span className="text-xs bg-gray-100 text-gray-500 font-bold px-2.5 py-1 rounded-full">
                    {auditLogs.length} Records
                  </span>
                </div>

                {auditLoading ? (
                  <div className="px-6 py-16 text-center text-gray-400 text-sm font-semibold">Loading audit logs...</div>
                ) : auditLogs.length === 0 ? (
                  <div className="px-6 py-16 text-center text-gray-400 flex flex-col items-center gap-3">
                    <ClipboardList className="h-10 w-10 text-gray-300" />
                    <div>
                      <p className="font-bold text-gray-700">No records found</p>
                      <p className="text-xs text-gray-400 mt-1">Run the Case Study simulation to generate assignments.</p>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase bg-gray-50/50">
                          <th className="py-3.5 px-6">Experiment</th>
                          <th className="py-3.5 px-6">Control Traffic</th>
                          <th className="py-3.5 px-6">Treatment Traffic</th>
                          <th className="py-3.5 px-6">Observed Split</th>
                          <th className="py-3.5 px-6">SRM Status</th>
                          <th className="py-3.5 px-6">Last Calculation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                        {auditLogs.map((log, idx) => {
                          const total = log.controlCount + log.treatmentCount;
                          const controlPct = total > 0 ? (log.controlCount / total) * 100 : 0;
                          const treatPct = total > 0 ? (log.treatmentCount / total) * 100 : 0;
                          return (
                            <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                              <td className="py-4 px-6 font-semibold text-gray-900">{log.experimentName}</td>
                              <td className="py-4 px-6">{log.controlCount.toLocaleString()} users</td>
                              <td className="py-4 px-6">{log.treatmentCount.toLocaleString()} users</td>
                              <td className="py-4 px-6 font-medium">
                                {controlPct.toFixed(1)}% / {treatPct.toFixed(1)}%
                              </td>
                              <td className="py-4 px-6">
                                <span className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded ${log.srmDetected
                                    ? "bg-rose-50 text-rose-700 border border-rose-100"
                                    : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                  }`}>
                                  {log.srmDetected ? "⚠️ SRM Detected" : "✓ Nominal"} · p={log.srmPValue ? log.srmPValue.toFixed(4) : "N/A"}
                                </span>
                              </td>
                              <td className="py-4 px-6 text-gray-400 text-xs">{new Date(log.calculatedAt).toLocaleString()}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
      <Footer />
    </>
  );
}
