import { CompanyProfileForm } from "@/ui/company/CompanyProfileForm";

export default function SettingsPage() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Company &amp; billing settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage company details, regulatory profile, user roles, and subscription.
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Regulatory profile</h2>
        <CompanyProfileForm />
      </section>
    </div>
  );
}


