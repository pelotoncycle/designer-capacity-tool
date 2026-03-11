
import clsx from "clsx";

interface BandwidthBarProps {
  capacity: number; // 0–100
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
}

export function BandwidthBar({
  capacity,
  showLabel = true,
  size = "md",
}: BandwidthBarProps) {
  const clamped = Math.min(Math.max(capacity, 0), 100);

  const color =
    clamped === 0
      ? "bg-emerald-400"
      : clamped < 50
      ? "bg-emerald-400"
      : clamped < 80
      ? "bg-amber-400"
      : "bg-rose-500";

  const trackHeight = size === "sm" ? "h-1.5" : size === "lg" ? "h-3" : "h-2";

  return (
    <div className="flex items-center gap-2 w-full">
      <div className={clsx("flex-1 rounded-full bg-slate-200 overflow-hidden", trackHeight)}>
        <div
          className={clsx("h-full rounded-full transition-all duration-500", color)}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <span
          className={clsx(
            "tabular-nums font-medium shrink-0",
            size === "sm" ? "text-xs" : "text-sm",
            clamped === 0
              ? "text-emerald-600"
              : clamped < 80
              ? "text-amber-600"
              : "text-rose-600"
          )}
        >
          {clamped}%
        </span>
      )}
    </div>
  );
}
