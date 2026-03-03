 "use client";

import { useEffect, useState } from "react";

type Scan = {
  id: string;
  overallScore: number;
  createdAt: string;
};

type Report = {
  companyName: string;
  generatedAt: string;
  scan: Scan;
  sections: { title: string; content: string }[];
};

export default function ReportsPage() {
  const [scans, setScans] = useState<Scan[]>([]);
  const [loadingScans, setLoadingScans] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadScans() {
    setLoadingScans(true);
    try {
      const res = await fetch("/api/compliance/scans");
      if (!res.ok) return;
      const data = await res.json();
      setScans(data.scans ?? []);
    } catch {
      // ignore initial error
    } finally {
      setLoadingScans(false);
    }
  }

  useEffect(() => {
    void loadScans();
  }, []);

  async function loadReport(scanId: string) {
    setLoadingReport(true);
    setError(null);
    try {
      const res = await fetch(`/api/reports/${scanId}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to load report.");
      } else {
        const data = await res.json();
        setSelectedReport(data.report);
      }
    } catch {
      setError("Failed to load report.");
    } finally {
      setLoadingReport(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Reports</h1>
        <p className="mt-1 text-sm text-slate-600">
          Audit reports, risk summaries, and board-ready compliance overviews.
        </p>
      </header>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Scan history</h2>
        {loadingScans ? (
          <p className="text-sm text-slate-500">Loading scans…</p>
        ) : scans.length === 0 ? (
          <p className="text-sm text-slate-500">
            No scans yet. Run a scan from the dashboard to generate your first report.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {scans.map((scan) => (
              <li
                key={scan.id}
                className="flex cursor-pointer items-center justify-between gap-3 py-3 transition-colors hover:bg-slate-50"
                onClick={() => loadReport(scan.id)}
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">
                    Score {scan.overallScore}/100{" "}
                    <span className="text-xs font-normal text-slate-500">
                      {new Date(scan.createdAt).toLocaleString()}
                    </span>
                  </p>
                </div>
                <span className="shrink-0 text-xs font-medium text-indigo-600">View</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selectedReport && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Report preview</h2>
          <p className="text-xs text-slate-500">
            {selectedReport.companyName} • Generated{" "}
            {new Date(selectedReport.generatedAt).toLocaleString()}
          </p>
          <div className="mt-6 space-y-6">
            {selectedReport.sections.map((section) => (
              <article key={section.title} className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">{section.title}</h3>
                <p className="text-sm text-slate-600">{section.content}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}


