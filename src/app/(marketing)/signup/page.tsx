"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();
  const [companyName, setCompanyName] = useState("");
  const [companySlug, setCompanySlug] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          companySlug,
          adminName,
          adminEmail,
          adminPassword
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Sign-up failed");
      } else {
        router.push("/onboarding");
      }
    } catch {
      setError("Sign-up failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <header className="mt-6">
        <h1 className="text-xl font-semibold">Create your company</h1>
        <p className="mt-1 text-sm text-slate-300">
          We&apos;ll create a tenant for your fintech and an admin account for you.
        </p>
      </header>

      <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-sm text-slate-200">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3">
            <label className="space-y-1">
              <span className="text-xs font-medium text-slate-200">Company name</span>
              <input
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:border-brand-400 focus:outline-none"
                placeholder="E.g. Acme Payments Ltd"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-slate-200">Company slug</span>
              <input
                required
                pattern="^[a-z0-9-]+$"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:border-brand-400 focus:outline-none"
                placeholder="E.g. acme-payments"
                value={companySlug}
                onChange={(e) => setCompanySlug(e.target.value)}
              />
              <p className="text-[10px] text-slate-500">
                Lowercase letters, numbers, and dashes only. Used in internal URLs.
              </p>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-slate-200">Your name</span>
              <input
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:border-brand-400 focus:outline-none"
                placeholder="Your full name"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-slate-200">Work email</span>
              <input
                type="email"
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:border-brand-400 focus:outline-none"
                placeholder="you@company.com"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-slate-200">Password</span>
              <input
                type="password"
                required
                minLength={8}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:border-brand-400 focus:outline-none"
                placeholder="Minimum 8 characters"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
              />
            </label>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-400"
          >
            {loading ? "Creating company…" : "Create company and continue"}
          </button>
        </form>
      </section>
    </div>
  );
}
