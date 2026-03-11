"use client";

import { format, parseISO, isValid, addDays, differenceInDays } from "date-fns";
import clsx from "clsx";
import type { Designer } from "@/types";

interface AvailabilityTimelineProps {
  designers: Designer[];
  weeks?: number;
}

const WEEKS = 8;

function getWeekStarts(count: number): Date[] {
  const today = new Date();
  return Array.from({ length: count }, (_, i) => addDays(today, i * 7));
}

function getProjectBlocks(
  designer: Designer,
  weekStarts: Date[]
): { weekIdx: number; width: number; label: string; color: string }[] {
  const blocks: { weekIdx: number; width: number; label: string; color: string }[] = [];
  const active = designer.projects.filter(
    (p) => p.projectStatus !== "complete"
  );

  active.forEach((p) => {
    const start = p.startDate ? parseISO(p.startDate) : new Date();
    const end = p.endDate ? parseISO(p.endDate) : addDays(new Date(), 90);
    if (!isValid(start) || !isValid(end)) return;

    const lastWeek = weekStarts[weekStarts.length - 1];
    const firstWeek = weekStarts[0];

    // Clamp to visible range
    const visStart = start < firstWeek ? firstWeek : start;
    const visEnd = end > addDays(lastWeek, 6) ? addDays(lastWeek, 6) : end;

    if (visEnd < firstWeek || visStart > addDays(lastWeek, 6)) return;

    const startOffset = differenceInDays(visStart, firstWeek);
    const duration = differenceInDays(visEnd, visStart) + 1;
    const totalDays = WEEKS * 7;

    blocks.push({
      weekIdx: startOffset,
      width: (duration / totalDays) * 100,
      label: `${p.projectName} (${p.allocation}%)`,
      color:
        p.allocation >= 80
          ? "#f43f5e"
          : p.allocation >= 50
          ? "#fbbf24"
          : "#60a5fa",
    });
  });

  return blocks;
}

export function AvailabilityTimeline({
  designers,
  weeks = WEEKS,
}: AvailabilityTimelineProps) {
  const weekStarts = getWeekStarts(weeks);
  const totalDays = weeks * 7;
  const today = new Date();

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[700px]">
        {/* Week header */}
        <div className="flex mb-3 ml-36">
          {weekStarts.map((ws, i) => (
            <div
              key={i}
              className="text-xs text-slate-500 font-medium"
              style={{ width: `${(7 / totalDays) * 100}%` }}
            >
              {format(ws, "MMM d")}
            </div>
          ))}
        </div>

        {/* Today marker */}
        <div className="relative">
          <div
            className="absolute top-0 bottom-0 w-px bg-indigo-400 z-10"
            style={{ left: `calc(${(36 / (36 + 100)) * 100}% + ${0}px)` }}
            title="Today"
          />

          {/* Designer rows */}
          <div className="space-y-2">
            {designers.map((d) => {
              const blocks = getProjectBlocks(d, weekStarts);
              const freeCapacity = 100 - d.currentCapacity;

              return (
                <div key={d.id} className="flex items-center gap-0">
                  {/* Name */}
                  <div className="w-36 shrink-0 pr-3">
                    <div className="text-xs font-medium text-slate-700 truncate">
                      {d.name.split(" ")[0]}
                    </div>
                    <div
                      className={clsx(
                        "text-[10px]",
                        freeCapacity >= 25
                          ? "text-emerald-600"
                          : freeCapacity >= 10
                          ? "text-amber-600"
                          : "text-rose-500"
                      )}
                    >
                      {freeCapacity}% free
                    </div>
                  </div>

                  {/* Timeline track */}
                  <div className="flex-1 relative h-8 bg-slate-100 rounded overflow-hidden">
                    {/* Available zone */}
                    <div className="absolute inset-0 bg-emerald-50" />

                    {/* Project blocks */}
                    {blocks.map((block, bi) => (
                      <div
                        key={bi}
                        title={block.label}
                        className="absolute top-1 bottom-1 rounded text-[10px] text-white flex items-center px-1 overflow-hidden"
                        style={{
                          left: `${(block.weekIdx / totalDays) * 100}%`,
                          width: `${block.width}%`,
                          backgroundColor: block.color,
                          opacity: 0.85,
                        }}
                      >
                        <span className="truncate">{block.label}</span>
                      </div>
                    ))}

                    {/* Today line inside track */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-indigo-500 z-10"
                      style={{ left: "0%" }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-4 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-rose-400 inline-block" />
            High allocation (&ge;80%)
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-amber-400 inline-block" />
            Mid allocation (50–79%)
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-blue-400 inline-block" />
            Low allocation (&lt;50%)
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300 inline-block" />
            Available
          </span>
        </div>
      </div>
    </div>
  );
}
