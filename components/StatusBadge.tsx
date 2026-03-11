
import clsx from "clsx";
import type { ProjectStatus } from "@/types";

const CONFIG: Record<
  ProjectStatus,
  { label: string; className: string }
> = {
  not_started: { label: "Not Started", className: "bg-slate-100 text-slate-600" },
  in_progress: { label: "In Progress", className: "bg-blue-100 text-blue-700" },
  on_hold: { label: "On Hold", className: "bg-amber-100 text-amber-700" },
  complete: { label: "Complete", className: "bg-emerald-100 text-emerald-700" },
  blocked: { label: "Blocked", className: "bg-rose-100 text-rose-700" },
};

interface StatusBadgeProps {
  status: ProjectStatus;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const { label, className } = CONFIG[status] ?? CONFIG["in_progress"];
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full font-medium",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
        className
      )}
    >
      {label}
    </span>
  );
}
