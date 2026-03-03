"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  MessageSquare,
  FileText,
  ClipboardList,
  Play,
  AlertTriangle,
  ChevronRight,
  Shield
} from "lucide-react";
import { MetricCard } from "@/ui/dashboard/MetricCard";
import { ScoreGauge } from "@/ui/dashboard/ScoreGauge";

type Scan = {
  id: string;
  overallScore: number;
  summary: string | null;
  status: string;
  createdAt: string;
};

type DocumentRow = {
  id: string;
  title: string;
  type: string;
  status: string;
  createdAt: string;
};

export default function DashboardPage() {
  const [scans, setScans] = useState<Scan[]>([]);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [loadingScans, setLoadingScans] = useState(true);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latestScan = scans[0] ?? null;

  async function loadData() {
    setLoadingScans(true);
    setLoadingDocs(true);
    setError(null);
    try {
      const [scansRes, docsRes] = await Promise.all([
        fetch("/api/compliance/scans"),
        fetch("/api/documents")
      ]);
      if (scansRes.ok) {
        const d = await scansRes.json();
        setScans(d.scans ?? []);
      }
      if (docsRes.ok) {
        const d = await docsRes.json();
        setDocuments(d.documents ?? []);
      }
    } catch {
      setError("Unable to load data.");
    } finally {
      setLoadingScans(false);
      setLoadingDocs(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function handleRunScan() {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch("/api/compliance/scan", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to run scan.");
      } else {
        await loadData();
      }
    } catch {
      setError("Failed to run scan.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Your compliance posture at a glance. Run scans, upload documents, and get AI-powered
            guidance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            Compliance Copilot
          </span>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {/* Hero: Compliance Score */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-6">
            <ScoreGauge score={latestScan?.overallScore ?? null} loading={loadingScans} />
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Compliance Score</h2>
              <p className="mt-1 max-w-sm text-sm text-slate-600">
                {latestScan
                  ? "Based on your most recent automated scan. Upload documents and complete your profile to improve accuracy."
                  : "Run your first scan to estimate your current regulatory posture."}
              </p>
              <button
                onClick={handleRunScan}
                disabled={running}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
              >
                <Play className="h-4 w-4" />
                {running ? "Running scan…" : "Run compliance scan"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/reports" className="block h-full">
          <MetricCard
            label="Total scans"
            value={loadingScans ? "…" : scans.length}
            subtext="Compliance assessments run"
            icon={ClipboardList}
          />
        </Link>
        <Link href="/documents" className="block h-full">
          <MetricCard
            label="Documents"
            value={loadingDocs ? "…" : documents.length}
            subtext="Policies & procedures uploaded"
            icon={FileText}
          />
        </Link>
        <div className="h-full">
          <MetricCard
            label="Latest score"
            value={latestScan ? `${latestScan.overallScore}` : "—"}
            subtext={latestScan ? new Date(latestScan.createdAt).toLocaleDateString() : "No scan yet"}
          />
        </div>
        <Link href="/chat" className="block h-full">
          <MetricCard
            label="Ask Copilot"
            value="Chat"
            subtext="Get compliance guidance"
            icon={MessageSquare}
          />
        </Link>
      </section>

      {/* Quick actions + Recent activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Quick actions */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900">Quick actions</h3>
          <div className="mt-4 space-y-2">
            <Link
              href="/chat"
              className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
            >
              <span className="flex items-center gap-3">
                <MessageSquare className="h-5 w-5 text-indigo-600" />
                Ask the compliance copilot
              </span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
            <Link
              href="/documents"
              className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
            >
              <span className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-indigo-600" />
                Upload documents
              </span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
            <button
              onClick={handleRunScan}
              disabled={running}
              className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:opacity-60"
            >
              <span className="flex items-center gap-3">
                <Shield className="h-5 w-5 text-indigo-600" />
                Run compliance scan
              </span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        </section>

        {/* Recent scans */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Recent scans</h3>
            <Link
              href="/reports"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
            >
              View all
            </Link>
          </div>
          <div className="mt-4">
            {loadingScans ? (
              <p className="py-8 text-center text-sm text-slate-500">Loading…</p>
            ) : scans.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No scans yet. Run your first scan to get started.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {scans.slice(0, 5).map((scan) => (
                  <li key={scan.id}>
                    <Link
                      href="/reports"
                      className="flex items-center justify-between py-3 text-sm transition-colors hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold ${
                            scan.overallScore >= 80
                              ? "bg-emerald-100 text-emerald-700"
                              : scan.overallScore >= 60
                                ? "bg-amber-100 text-amber-700"
                                : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {scan.overallScore}
                        </span>
                        <div>
                          <p className="font-medium text-slate-900">
                            Scan {new Date(scan.createdAt).toLocaleDateString()}
                          </p>
                          <p className="text-xs text-slate-500">
                            {new Date(scan.createdAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
