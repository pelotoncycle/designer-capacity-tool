
import { format, parseISO, isValid, differenceInDays } from "date-fns";
import clsx from "clsx";
import type { Project } from "@/types";
import { StatusBadge } from "./StatusBadge";
import { Users, Calendar, AlertCircle } from "lucide-react";

interface ProjectRowProps {
  project: Project;
  onClick?: () => void;
}

const priorityDot: Record<string, string> = {
  high: "bg-rose-500",
  medium: "bg-amber-400",
  low: "bg-slate-300",
};

export function ProjectRow({ project, onClick }: ProjectRowProps) {
  const dueDate = project.dueDate ? parseISO(project.dueDate) : null;
  const daysLeft = dueDate && isValid(dueDate) ? differenceInDays(dueDate, new Date()) : null;

  const isOverdue = daysLeft !== null && daysLeft < 0 && project.status !== "complete";
  const isDueSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 7 && project.status !== "complete";

  return (
    <div
      className={clsx(
        "flex items-center gap-4 p-4 bg-white rounded-xl border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition-all",
        onClick && "cursor-pointer"
      )}
      onClick={onClick}
    >
      {/* Priority dot */}
      <div
        className={clsx(
          "w-2 h-2 rounded-full shrink-0",
          priorityDot[project.priority] ?? "bg-slate-300"
        )}
        title={`${project.priority} priority`}
      />

      {/* Project name + team */}
      <div className="flex-1 min-w-0">
        <div className="font-medium text-slate-900 truncate text-sm">
          {project.name}
        </div>
        <div className="text-xs text-slate-500 mt-0.5">{project.team}</div>
      </div>

      {/* Status */}
      <StatusBadge status={project.status} />

      {/* Due date */}
      <div
        className={clsx(
          "flex items-center gap-1 text-xs font-medium shrink-0",
          isOverdue
            ? "text-rose-600"
            : isDueSoon
            ? "text-amber-600"
            : "text-slate-500"
        )}
      >
        {isOverdue && <AlertCircle className="w-3.5 h-3.5" />}
        {dueDate && isValid(dueDate) ? (
          <>
            <Calendar className="w-3.5 h-3.5" />
            {format(dueDate, "MMM d")}
            {daysLeft !== null && daysLeft >= 0 && project.status !== "complete" && (
              <span className="text-slate-400">({daysLeft}d)</span>
            )}
            {isOverdue && <span>(overdue)</span>}
          </>
        ) : (
          <span className="text-slate-300">—</span>
        )}
      </div>

      {/* Designers */}
      <div className="flex items-center gap-1 text-xs text-slate-500 shrink-0">
        <Users className="w-3.5 h-3.5" />
        {project.designers.length}
      </div>

      {/* Progress */}
      <div className="w-20 shrink-0">
        <div className="flex justify-between text-xs text-slate-400 mb-1">
          <span>{project.percentComplete}%</span>
        </div>
        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={clsx(
              "h-full rounded-full",
              project.status === "complete"
                ? "bg-emerald-400"
                : project.status === "blocked"
                ? "bg-rose-400"
                : "bg-indigo-400"
            )}
            style={{ width: `${project.percentComplete}%` }}
          />
        </div>
      </div>
    </div>
  );
}
