
import clsx from "clsx";
import type { LucideIcon } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: "up" | "down" | "neutral";
  color?: "indigo" | "emerald" | "amber" | "rose" | "sky";
}

const colorMap = {
  indigo: {
    icon: "text-indigo-600",
    bg: "bg-indigo-50",
    value: "text-indigo-700",
  },
  emerald: {
    icon: "text-emerald-600",
    bg: "bg-emerald-50",
    value: "text-emerald-700",
  },
  amber: {
    icon: "text-amber-600",
    bg: "bg-amber-50",
    value: "text-amber-700",
  },
  rose: {
    icon: "text-rose-600",
    bg: "bg-rose-50",
    value: "text-rose-700",
  },
  sky: {
    icon: "text-sky-600",
    bg: "bg-sky-50",
    value: "text-sky-700",
  },
};

export function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = "indigo",
}: MetricCardProps) {
  const colors = colorMap[color];
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-start gap-4">
      <div className={clsx("rounded-lg p-2.5", colors.bg)}>
        <Icon className={clsx("w-5 h-5", colors.icon)} />
      </div>
      <div>
        <p className="text-sm text-slate-500">{title}</p>
        <p className={clsx("text-2xl font-bold mt-0.5", colors.value)}>
          {value}
        </p>
        {subtitle && (
          <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
