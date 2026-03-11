
import { format, parseISO, isValid, differenceInDays } from "date-fns";
import { Clock, Briefcase, ChevronRight } from "lucide-react";
import clsx from "clsx";
import type { Designer } from "@/types";
import { BandwidthBar } from "./BandwidthBar";
import { StatusBadge } from "./StatusBadge";

interface DesignerCardProps {
  designer: Designer;
  onClick?: () => void;
  compact?: boolean;
}

function Avatar({ name, color }: { name: string; color: string }) {
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
  return (
    <div
      className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
      style={{ backgroundColor: color }}
    >
      {initials}
    </div>
  );
}

function AvailabilityChip({ date, capacity }: { date: string | null; capacity: number }) {
  const freeCapacity = 100 - capacity;

  if (freeCapacity >= 25 || !date) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Available now
      </span>
    );
  }

  const parsed = date ? parseISO(date) : null;
  if (!parsed || !isValid(parsed)) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
        TBD
      </span>
    );
  }

  const days = differenceInDays(parsed, new Date());
  const formatted = format(parsed, "MMM d");

  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full",
        days <= 7
          ? "text-amber-700 bg-amber-50"
          : days <= 30
          ? "text-blue-700 bg-blue-50"
          : "text-slate-600 bg-slate-100"
      )}
    >
      <Clock className="w-3 h-3" />
      Free {formatted}
      {days <= 7 && ` (${days}d)`}
    </span>
  );
}

export function DesignerCard({ designer, onClick, compact = false }: DesignerCardProps) {
  const activeProjects = designer.projects.filter(
    (p) => p.projectStatus !== "complete"
  );

  return (
    <div
      className={clsx(
        "bg-white rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:shadow-sm transition-all",
        onClick && "cursor-pointer"
      )}
      onClick={onClick}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar name={designer.name} color={designer.avatarColor} />
          <div className="min-w-0">
            <div className="font-semibold text-slate-900 truncate text-sm">
              {designer.name}
            </div>
            <div className="text-xs text-slate-500 truncate">
              {designer.role} · {designer.team}
            </div>
          </div>
        </div>
        {onClick && <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />}
      </div>

      {/* Bandwidth bar */}
      <div className="mt-3">
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs text-slate-500">Bandwidth used</span>
        </div>
        <BandwidthBar capacity={designer.currentCapacity} size="md" />
      </div>

      {/* Availability chip */}
      <div className="mt-3">
        <AvailabilityChip
          date={designer.nextAvailableDate}
          capacity={designer.currentCapacity}
        />
      </div>

      {/* Active projects (collapsed in compact mode) */}
      {!compact && activeProjects.length > 0 && (
        <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
            <Briefcase className="w-3 h-3" />
            Active projects
          </div>
          {activeProjects.slice(0, 3).map((p) => (
            <div
              key={p.projectId}
              className="flex items-center justify-between gap-2"
            >
              <span className="text-xs text-slate-700 truncate">{p.projectName}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <StatusBadge status={p.projectStatus} size="sm" />
                <span className="text-xs text-slate-400">{p.allocation}%</span>
              </div>
            </div>
          ))}
          {activeProjects.length > 3 && (
            <div className="text-xs text-indigo-600 font-medium">
              +{activeProjects.length - 3} more
            </div>
          )}
        </div>
      )}

      {/* Skills */}
      {!compact && designer.skills.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {designer.skills.map((skill) => (
            <span
              key={skill}
              className="text-xs bg-slate-100 text-slate-600 rounded px-1.5 py-0.5"
            >
              {skill}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
