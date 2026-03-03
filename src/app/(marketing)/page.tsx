export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col justify-between gap-8">
      <section className="mt-10 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-300">
          Compliance Copilot
        </p>
        <h1 className="text-balance text-3xl font-semibold leading-tight sm:text-4xl">
          AI compliance copilot for UK fintech startups.
        </h1>
        <p className="text-sm text-slate-300">
          Check regulatory compliance, analyze policies, and run audit-ready scans with a secure,
          multi-tenant SaaS built for financial services.
        </p>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3">
          <a
            href="/signup"
            className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-400"
          >
            Get started
          </a>
          <a
            href="/signin"
            className="inline-flex items-center justify-center rounded-lg border border-slate-700 px-4 py-3 text-sm font-semibold text-slate-100 hover:bg-slate-900"
          >
            Sign in
          </a>
        </div>
        <p className="text-[11px] text-slate-400">
          By continuing you agree to our processing of data for compliance analysis. Do not upload
          production customer data during evaluation.
        </p>
      </section>
    </div>
  );
}
