import { LucideIcon } from "lucide-react";

type MetricCardProps = {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: LucideIcon;
  trend?: "up" | "down" | "neutral";
  href?: string;
};

export function MetricCard({ label, value, subtext, icon: Icon, trend, href }: MetricCardProps) {
  const Wrapper = href ? "a" : "div";
  const content = (
    <>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
          {subtext && <p className="mt-0.5 text-xs text-slate-500">{subtext}</p>}
        </div>
        {Icon && (
          <div className="rounded-lg bg-indigo-50 p-2">
            <Icon className="h-5 w-5 text-indigo-600" />
          </div>
        )}
      </div>
      {trend && (
        <p
          className={`mt-2 text-xs font-medium ${
            trend === "up" ? "text-emerald-600" : trend === "down" ? "text-rose-600" : "text-slate-500"
          }`}
        >
          {trend === "up" && "↑ Improving"}
          {trend === "down" && "↓ Needs attention"}
          {trend === "neutral" && "— Stable"}
        </p>
      )}
    </>
  );

  return (
    <Wrapper
      href={href}
      className={`flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${
        href ? "cursor-pointer" : ""
      }`}
    >
      {content}
    </Wrapper>
  );
}
