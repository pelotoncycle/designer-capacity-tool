import { getMockData } from "@/lib/capacity";
import { DesignerCard } from "@/components/DesignerCard";
import { BandwidthBar } from "@/components/BandwidthBar";
import { StatusBadge } from "@/components/StatusBadge";
import { format, parseISO, isValid } from "date-fns";
import { Users, Filter } from "lucide-react";

async function getData() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/designers`, { next: { revalidate: 300 } });
    if (res.ok) {
      const { designers } = await res.json();
      return designers;
    }
  } catch {}
  return getMockData().designers;
}

export default async function DesignersPage() {
  const designers = await getData();

  // Group by team
  const teams = Array.from(new Set(designers.map((d: { team: string }) => d.team))) as string[];

  return (
    <div className="space-y-8 max-w-7xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Designers</h1>
          <p className="text-slate-500 mt-1 text-sm">
            {designers.length} designers across {teams.length} teams
          </p>
        </div>
      </div>

      {/* Summary bar */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left px-5 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide">Designer</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide">Team</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide">Bandwidth</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide">Active Projects</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500 text-xs uppercase tracking-wide">Next Available</th>
            </tr>
          </thead>
          <tbody>
            {designers.map((d: {
              id: string;
              name: string;
              role: string;
              team: string;
              avatarColor: string;
              currentCapacity: number;
              nextAvailableDate: string | null;
              projects: { projectStatus: string; projectName: string; allocation: number; projectDueDate: string | null }[];
            }, i: number) => {
              const activeProjects = d.projects.filter(
                (p) => p.projectStatus !== "complete"
              );
              const initials = d.name.split(" ").slice(0, 2).map((n: string) => n[0]).join("");
              const freeCapacity = 100 - d.currentCapacity;
              const nextDate = d.nextAvailableDate ? parseISO(d.nextAvailableDate) : null;

              return (
                <tr
                  key={d.id}
                  className={`border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors ${i % 2 === 0 ? "" : "bg-slate-50/40"}`}
                >
                  {/* Designer */}
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: d.avatarColor }}
                      >
                        {initials}
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{d.name}</div>
                        <div className="text-xs text-slate-400">{d.role}</div>
                      </div>
                    </div>
                  </td>

                  {/* Team */}
                  <td className="px-5 py-3.5">
                    <span className="text-slate-600">{d.team}</span>
                  </td>

                  {/* Bandwidth */}
                  <td className="px-5 py-3.5 w-44">
                    <BandwidthBar capacity={d.currentCapacity} size="sm" />
                  </td>

                  {/* Active projects */}
                  <td className="px-5 py-3.5">
                    <div className="space-y-1">
                      {activeProjects.slice(0, 2).map((p) => (
                        <div key={p.projectName} className="flex items-center gap-1.5 text-xs">
                          <StatusBadge status={p.projectStatus as "in_progress" | "not_started" | "on_hold" | "complete" | "blocked"} size="sm" />
                          <span className="text-slate-600 truncate max-w-[140px]">{p.projectName}</span>
                          <span className="text-slate-400">({p.allocation}%)</span>
                        </div>
                      ))}
                      {activeProjects.length === 0 && (
                        <span className="text-xs text-emerald-600 font-medium">Free</span>
                      )}
                      {activeProjects.length > 2 && (
                        <span className="text-xs text-slate-400">+{activeProjects.length - 2} more</span>
                      )}
                    </div>
                  </td>

                  {/* Next available */}
                  <td className="px-5 py-3.5">
                    {freeCapacity >= 25 ? (
                      <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
                        Available now
                      </span>
                    ) : nextDate && isValid(nextDate) ? (
                      <div>
                        <span className="text-sm font-medium text-slate-800">
                          {format(nextDate, "MMM d, yyyy")}
                        </span>
                        <div className="text-xs text-slate-400 mt-0.5">
                          When {activeProjects[0]?.projectName?.slice(0, 20)} ends
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">TBD</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Team cards view */}
      <div>
        <h2 className="font-semibold text-slate-900 mb-4">By Team</h2>
        {teams.map((team) => {
          const teamDesigners = designers.filter((d: { team: string }) => d.team === team);
          return (
            <div key={team} className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-4 h-4 text-slate-400" />
                <h3 className="text-sm font-semibold text-slate-700">{team}</h3>
                <span className="text-xs text-slate-400">({teamDesigners.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {teamDesigners.map((d: Parameters<typeof DesignerCard>[0]['designer']) => (
                  <DesignerCard key={d.id} designer={d} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
