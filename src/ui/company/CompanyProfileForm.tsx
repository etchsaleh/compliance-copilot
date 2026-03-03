"use client";

import { useEffect, useState } from "react";

type Profile = {
  businessType: string;
  servicesOffered: string;
  customerGeography: string;
  dataHandlingPractices: string;
  licensingStatus: string;
  additionalNotes?: string;
};

type Props = {
  onCompleted?: () => void;
};

export function CompanyProfileForm({ onCompleted }: Props) {
  const [profile, setProfile] = useState<Profile>({
    businessType: "",
    servicesOffered: "",
    customerGeography: "",
    dataHandlingPractices: "",
    licensingStatus: "",
    additionalNotes: ""
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/company/profile", { method: "GET" });
        if (!res.ok) {
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (!cancelled && data.profile) {
          setProfile({
            businessType: data.profile.businessType ?? "",
            servicesOffered: data.profile.servicesOffered ?? "",
            customerGeography: data.profile.customerGeography ?? "",
            dataHandlingPractices: data.profile.dataHandlingPractices ?? "",
            licensingStatus: data.profile.licensingStatus ?? "",
            additionalNotes: data.profile.additionalNotes ?? ""
          });
        }
      } catch {
        // ignore initial load errors
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/company/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile)
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to save company profile.");
      } else {
        setSaved(true);
        if (onCompleted) onCompleted();
      }
    } catch {
      setError("Failed to save company profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-sm">
      {loading && <p className="text-xs text-slate-500">Loading existing profile…</p>}

      <div className="grid gap-3">
        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Business type</span>
          <input
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="E.g. B2C payments, lending, brokerage…"
            value={profile.businessType}
            onChange={(e) => setProfile((p) => ({ ...p, businessType: e.target.value }))}
          />
        </label>

        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Services offered</span>
          <textarea
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            rows={2}
            placeholder="E.g. issuing cards, e-money, remittance, savings…"
            value={profile.servicesOffered}
            onChange={(e) => setProfile((p) => ({ ...p, servicesOffered: e.target.value }))}
          />
        </label>

        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Customer geography</span>
          <input
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="E.g. UK only, UK + EU, global…"
            value={profile.customerGeography}
            onChange={(e) => setProfile((p) => ({ ...p, customerGeography: e.target.value }))}
          />
        </label>

        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Data handling practices</span>
          <textarea
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            rows={2}
            placeholder="How you collect, process, and store customer data."
            value={profile.dataHandlingPractices}
            onChange={(e) => setProfile((p) => ({ ...p, dataHandlingPractices: e.target.value }))}
          />
        </label>

        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Licensing status</span>
          <input
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="E.g. FCA authorised, EMI, PSD agent, sandbox…"
            value={profile.licensingStatus}
            onChange={(e) => setProfile((p) => ({ ...p, licensingStatus: e.target.value }))}
          />
        </label>

        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600">Additional notes (optional)</span>
          <textarea
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            rows={2}
            placeholder="Anything else that may affect your regulatory profile."
            value={profile.additionalNotes}
            onChange={(e) => setProfile((p) => ({ ...p, additionalNotes: e.target.value }))}
          />
        </label>
      </div>

      {error && <p className="text-xs text-rose-600">{error}</p>}
      {saved && !error && <p className="text-xs text-emerald-600">Profile saved.</p>}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
      >
        {saving ? "Saving…" : "Save company profile"}
      </button>
    </form>
  );
}

