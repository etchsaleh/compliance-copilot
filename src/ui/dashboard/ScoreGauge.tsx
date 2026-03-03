"use client";

type ScoreGaugeProps = {
  score: number | null;
  loading?: boolean;
  size?: "sm" | "md" | "lg";
};

export function ScoreGauge({ score, loading, size = "lg" }: ScoreGaugeProps) {
  const displayScore = score ?? 0;
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (displayScore / 100) * circumference;

  const color =
    displayScore >= 80 ? "stroke-emerald-500" : displayScore >= 60 ? "stroke-amber-500" : "stroke-rose-500";

  const sizeClasses = {
    sm: "h-24 w-24",
    md: "h-32 w-32",
    lg: "h-40 w-40"
  };

  return (
    <div className={`relative ${sizeClasses[size]}`}>
      <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-slate-200"
        />
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={loading ? circumference : strokeDashoffset}
          className={`${color} transition-all duration-700 ease-out`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-slate-900">
          {loading ? "…" : score != null ? score : "—"}
        </span>
        <span className="text-xs font-medium text-slate-500">/ 100</span>
      </div>
    </div>
  );
}
