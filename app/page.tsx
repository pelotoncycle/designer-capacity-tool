import { Users, Briefcase, Clock, TrendingUp, RefreshCw } from "lucide-react";
import { MetricCard } from "@/components/MetricCard";
import { DesignerCard } from "@/components/DesignerCard";
import { ProjectRow } from "@/components/ProjectRow";
import { CapacityChart } from "@/components/CapacityChart";
import { AvailabilityTimeline } from "@/components/AvailabilityTimeline";
import { getMockData, computeCapacityMetrics, buildBandwidthForecast, getAvailabilityWindows } from "@/lib/capacity";
import type { Designer, Project } from "@/types";

async function getData(): Promise<{ designers: Designer[]; projects: Project[] }> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const [designersRes, projectsRes] = await Promise.all([
      fetch(`${baseUrl}/api/designers`, { next: { revalidate: 300 } }),
      fetch(`${baseUrl}/api/projects`, { next: { revalidate: 300 } }),
    ]);
    if (designersRes.ok && projectsRes.ok) {
      const { designers } = (await designersRes.json()) as { designers: Designer[] };
      const { projects } = (await projectsRes.json()) as { projects: Project[] };
      return { designers, projects };
    }
  } catch {
    // fall through to mock
  }
  return getMockData();
}

export default async function DashboardPage() {
  const { designers, projects } = await getData();

  const metrics = computeCapacityMetrics(designers);
  const forecast = buildBandwidthForecast(designers, 8);
  const availability = getAvailabilityWindows(designers);

  const activeProjects = projects
    .filter((p: Project) => p.status === "in_progress" || p.status === "not_started")
    .sort((a: Project, b: Project) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    })
    .slice(0, 5);

  const soonFree = availability
    .filter((a) => a.availableFrom !== "TBD" && a.availableCapacity < 25)
    .slice(0, 4);

  const nowAvailable = designers
    .filter((d: Designer) => d.currentCapacity < 50)
    .slice(0, 4);

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Page header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Design Capacity</h1>
          <p className="text-slate-500 mt-1 text-sm">
            Real-time bandwidth across all design teams &middot;{" "}
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <button className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-2 hover:border-slate-300 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" />
          Sync Asana
        </button>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Designers"
          value={metrics.totalDesigners}
          subtitle="across all teams"
          icon={Users}
          color="indigo"
        />
        <MetricCard
          title="Available Now"
          value={metrics.availableNow + metrics.partiallyAvailable}
          subtitle={`${metrics.availableNow} fully free, ${metrics.partiallyAvailable} partial`}
          icon={Clock}
          color="emerald"
        />
        <MetricCard
          title="Avg. Bandwidth Used"
          value={`${metrics.averageCapacityUsed}%`}
          subtitle="across active designers"
          icon={TrendingUp}
          color={
            metrics.averageCapacityUsed > 80
              ? "rose"
              : metrics.averageCapacityUsed > 60
              ? "amber"
              : "emerald"
          }
        />
        <MetricCard
          title="Freeing Up This Week"
          value={metrics.designersFreingUpThisWeek}
          subtitle={`+${metrics.designersFreingUpThisMonth} more this month`}
          icon={Briefcase}
          color="sky"
        />
      </div>

      {/* Bandwidth forecast chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="mb-5">
          <h2 className="font-semibold text-slate-900">8-Week Bandwidth Forecast</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Team availability outlook based on current project end dates
          </p>
        </div>
        <CapacityChart data={forecast} />
      </div>

      {/* Two-column: Active projects + Available designers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active projects */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">Active Projects</h2>
            <a href="/projects" className="text-xs text-indigo-600 font-medium hover:underline">
              View all
            </a>
          </div>
          <div className="space-y-2">
            {activeProjects.map((p: Project) => (
              <ProjectRow key={p.id} project={p} />
            ))}
          </div>
        </div>

        {/* Available designers */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">Available Now</h2>
            <a href="/designers" className="text-xs text-indigo-600 font-medium hover:underline">
              View all
            </a>
          </div>
          <div className="space-y-2">
            {nowAvailable.length > 0 ? (
              nowAvailable.map((d: Designer) => (
                <DesignerCard key={d.id} designer={d} compact />
              ))
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
                All designers are currently fully booked.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Availability timeline */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="mb-5">
          <h2 className="font-semibold text-slate-900">Availability Timeline</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Project commitments over the next 8 weeks &mdash; hover bars for details
          </p>
        </div>
        <AvailabilityTimeline designers={designers.slice(0, 8)} weeks={8} />
      </div>

      {/* Freeing up soon */}
      {soonFree.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">Freeing Up Soon</h2>
            <a href="/availability" className="text-xs text-indigo-600 font-medium hover:underline">
              Full forecast
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {soonFree.map((w) => {
              const d = designers.find((ds: Designer) => ds.id === w.designerId);
              if (!d) return null;
              return <DesignerCard key={d.id} designer={d} compact />;
            })}
          </div>
        </div>
      )}
    </div>
  );
}
