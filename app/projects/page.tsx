import { getMockData } from "@/lib/capacity";
import { ProjectRow } from "@/components/ProjectRow";
import { StatusBadge } from "@/components/StatusBadge";
import { format, parseISO, isValid } from "date-fns";
import type { Project, ProjectStatus } from "@/types";
import { FolderKanban } from "lucide-react";

async function getData() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/projects`, { next: { revalidate: 300 } });
    if (res.ok) {
      const { projects } = await res.json();
      return projects;
    }
  } catch {}
  return getMockData().projects;
}

const STATUS_ORDER: ProjectStatus[] = [
  "blocked",
  "in_progress",
  "not_started",
  "on_hold",
  "complete",
];

export default async function ProjectsPage() {
  const projects: Project[] = await getData();

  const sorted = [...projects].sort(
    (a, b) =>
      STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
      (a.dueDate && b.dueDate
        ? new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
        : 0)
  );

  const statusGroups = STATUS_ORDER.reduce<Record<string, Project[]>>(
    (acc, s) => ({ ...acc, [s]: sorted.filter((p) => p.status === s) }),
    {}
  );

  const active = projects.filter(
    (p) => p.status === "in_progress" || p.status === "not_started" || p.status === "blocked"
  );

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
        <p className="text-slate-500 mt-1 text-sm">
          {active.length} active · {projects.filter((p) => p.status === "complete").length} complete
        </p>
      </div>

      {/* Status summary pills */}
      <div className="flex flex-wrap gap-2">
        {STATUS_ORDER.map((s) => {
          const count = statusGroups[s]?.length ?? 0;
          if (count === 0) return null;
          return (
            <div key={s} className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-3 py-1.5">
              <StatusBadge status={s} size="sm" />
              <span className="text-sm font-semibold text-slate-700">{count}</span>
            </div>
          );
        })}
      </div>

      {/* Active projects detail table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <FolderKanban className="w-4 h-4 text-slate-400" />
          <h2 className="font-semibold text-slate-900 text-sm">All Projects</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left px-5 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide">Project</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide">Status</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide">Due Date</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide">Designers</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide">Progress</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => {
              const dueDate = p.dueDate ? parseISO(p.dueDate) : null;
              return (
                <tr
                  key={p.id}
                  className="border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors"
                >
                  <td className="px-5 py-4">
                    <div>
                      <div className="font-medium text-slate-900">{p.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{p.team}</div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {dueDate && isValid(dueDate)
                      ? format(dueDate, "MMM d, yyyy")
                      : "—"}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1">
                      {p.designers.slice(0, 3).map((d) => (
                        <span
                          key={d.designerId}
                          className="text-xs bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-medium"
                        >
                          {d.designerName.split(" ")[0]}
                          <span className="text-indigo-400 ml-0.5">·{d.allocation}%</span>
                        </span>
                      ))}
                      {p.designers.length === 0 && (
                        <span className="text-xs text-slate-400 italic">Unassigned</span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 w-32">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            p.status === "complete"
                              ? "bg-emerald-400"
                              : p.status === "blocked"
                              ? "bg-rose-400"
                              : "bg-indigo-400"
                          }`}
                          style={{ width: `${p.percentComplete}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-500 w-8 text-right tabular-nums">
                        {p.percentComplete}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
