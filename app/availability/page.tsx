import { getMockData, getAvailabilityWindows, buildBandwidthForecast } from "@/lib/capacity";
import { AvailabilityTimeline } from "@/components/AvailabilityTimeline";
import { CapacityChart } from "@/components/CapacityChart";
import { DesignerCard } from "@/components/DesignerCard";
import { format, parseISO, isValid, differenceInDays } from "date-fns";
import { Clock, CheckCircle, AlertTriangle } from "lucide-react";
import type { Designer } from "@/types";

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

function AvailabilityRow({ designer }: { designer: Designer }) {
  const freeCapacity = 100 - designer.currentCapacity;
  const nextDate = designer.nextAvailableDate ? parseISO(designer.nextAvailableDate) : null;
  const daysUntilFree =
    nextDate && isValid(nextDate) ? differenceInDays(nextDate, new Date()) : null;

  const activeProjects = designer.projects
    .filter((p) => p.projectStatus !== "complete" && p.projectStatus !== "on_hold")
    .sort((a, b) =>
      a.endDate && b.endDate
        ? new Date(a.endDate).getTime() - new Date(b.endDate).getTime()
        : 0
    );

  const isAvailableNow = freeCapacity >= 25;

  return (
    <div className="flex items-start gap-4 bg-white rounded-xl border border-slate-200 p-4 hover:border-indigo-200 hover:shadow-sm transition-all">
      {/* Avatar */}
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0 mt-0.5"
        style={{ backgroundColor: designer.avatarColor }}
      >
        {designer.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-slate-900 text-sm">{designer.name}</span>
          <span className="text-xs text-slate-400">{designer.role} · {designer.team}</span>
        </div>

        {/* Current projects */}
        {activeProjects.length > 0 && (
          <div className="mt-2 space-y-1">
            {activeProjects.map((p) => (
              <div key={p.projectId} className="flex items-center gap-2 text-xs">
                <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                <span className="text-slate-600 truncate">{p.projectName}</span>
                <span className="text-slate-400 shrink-0">
                  {p.allocation}% · ends{" "}
                  {p.endDate && isValid(parseISO(p.endDate))
                    ? format(parseISO(p.endDate), "MMM d")
                    : "TBD"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Availability badge */}
      <div className="shrink-0 text-right">
        {isAvailableNow ? (
          <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
            <CheckCircle className="w-4 h-4" />
            <div>
              <div className="text-xs font-semibold">Available now</div>
              <div className="text-xs text-emerald-600">{freeCapacity}% capacity free</div>
            </div>
          </div>
        ) : daysUntilFree !== null && daysUntilFree <= 7 ? (
          <div className="flex items-center gap-1.5 text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
            <AlertTriangle className="w-4 h-4" />
            <div>
              <div className="text-xs font-semibold">
                Free in {daysUntilFree}d
              </div>
              <div className="text-xs text-amber-600">
                {nextDate && isValid(nextDate) ? format(nextDate, "MMM d") : ""}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
            <Clock className="w-4 h-4" />
            <div>
              <div className="text-xs font-semibold">
                {nextDate && isValid(nextDate)
                  ? format(nextDate, "MMM d")
                  : "TBD"}
              </div>
              <div className="text-xs text-slate-400">
                {daysUntilFree !== null ? `${daysUntilFree} days` : "unknown"}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default async function AvailabilityPage() {
  const designers: Designer[] = await getData();
  const windows = getAvailabilityWindows(designers);
  const forecast = buildBandwidthForecast(designers, 10);

  const availableNow = designers.filter((d) => (100 - d.currentCapacity) >= 25);
  const freingUpSoon = designers
    .filter((d) => {
      const freeCapacity = 100 - d.currentCapacity;
      if (freeCapacity >= 25) return false;
      if (!d.nextAvailableDate) return false;
      const nd = parseISO(d.nextAvailableDate);
      return isValid(nd) && differenceInDays(nd, new Date()) <= 30;
    })
    .sort((a, b) =>
      a.nextAvailableDate && b.nextAvailableDate
        ? new Date(a.nextAvailableDate).getTime() - new Date(b.nextAvailableDate).getTime()
        : 0
    );
  const fullyBooked = designers.filter(
    (d) => d.currentCapacity >= 80 && (!d.nextAvailableDate || differenceInDays(parseISO(d.nextAvailableDate ?? ""), new Date()) > 30)
  );

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Availability</h1>
        <p className="text-slate-500 mt-1 text-sm">
          Find the right designer for your next project
        </p>
      </div>

      {/* Quick-find sections */}
      <div className="space-y-6">
        {/* Available now */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <h2 className="font-semibold text-slate-900">Available Now</h2>
            <span className="text-xs text-slate-400 bg-slate-100 rounded-full px-2 py-0.5">
              {availableNow.length}
            </span>
          </div>
          {availableNow.length > 0 ? (
            <div className="space-y-2">
              {availableNow.map((d) => <AvailabilityRow key={d.id} designer={d} />)}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-400 text-sm">
              No designers with 25%+ capacity available right now.
            </div>
          )}
        </div>

        {/* Freeing up soon */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 rounded-full bg-amber-400" />
            <h2 className="font-semibold text-slate-900">Freeing Up Within 30 Days</h2>
            <span className="text-xs text-slate-400 bg-slate-100 rounded-full px-2 py-0.5">
              {freingUpSoon.length}
            </span>
          </div>
          {freingUpSoon.length > 0 ? (
            <div className="space-y-2">
              {freingUpSoon.map((d) => <AvailabilityRow key={d.id} designer={d} />)}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-400 text-sm">
              No designers freeing up in the next 30 days.
            </div>
          )}
        </div>

        {/* Fully booked */}
        {fullyBooked.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-rose-400" />
              <h2 className="font-semibold text-slate-900">Fully Booked</h2>
              <span className="text-xs text-slate-400 bg-slate-100 rounded-full px-2 py-0.5">
                {fullyBooked.length}
              </span>
            </div>
            <div className="space-y-2">
              {fullyBooked.map((d) => <AvailabilityRow key={d.id} designer={d} />)}
            </div>
          </div>
        )}
      </div>

      {/* 10-week timeline */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="mb-5">
          <h2 className="font-semibold text-slate-900">10-Week Forecast</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Team availability by week — plan resourcing ahead of time
          </p>
        </div>
        <CapacityChart data={forecast} />
      </div>

      {/* Gantt-style timeline */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="mb-5">
          <h2 className="font-semibold text-slate-900">Project Commitment Timeline</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            8-week view of who is committed to what — and when gaps open up
          </p>
        </div>
        <AvailabilityTimeline designers={designers} weeks={8} />
      </div>
    </div>
  );
}
