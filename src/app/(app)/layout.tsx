import { AppSidebar } from "@/ui/dashboard/AppSidebar";
import { MobileNav } from "@/ui/dashboard/MobileNav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <AppSidebar />
      <main className="lg:pl-64">
        <div className="min-h-screen pb-20 lg:pb-8">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </div>
        <MobileNav />
      </main>
    </div>
  );
}
