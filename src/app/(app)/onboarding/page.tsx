import { CompanyProfileForm } from "@/ui/company/CompanyProfileForm";
import Link from "next/link";

export default function OnboardingPage() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <header className="mt-4">
        <h1 className="text-xl font-semibold text-slate-900">Company onboarding</h1>
        <p className="mt-1 text-sm text-slate-600">
          Tell Compliance Copilot about your fintech so we can personalize your regulatory coverage.
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="mb-4 text-sm text-slate-600">
          Start by describing your business model, customers, and regulatory footprint. You can always
          refine this later in settings.
        </p>
        <CompanyProfileForm />
        <p className="mt-4 text-xs text-slate-500">
          Already set this up?{" "}
          <Link href="/dashboard" className="font-medium text-indigo-600 hover:text-indigo-500">
            Go to dashboard
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
