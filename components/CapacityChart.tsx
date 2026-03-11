"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { BandwidthSnapshot } from "@/types";

interface CapacityChartProps {
  data: BandwidthSnapshot[];
}

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; fill: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + p.value, 0);
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-lg text-sm">
      <p className="font-semibold text-slate-800 mb-2">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex justify-between gap-4 items-center">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span
              className="w-2.5 h-2.5 rounded-sm"
              style={{ backgroundColor: p.fill }}
            />
            {p.name}
          </span>
          <span className="font-medium">{p.value}</span>
        </div>
      ))}
      <div className="border-t border-slate-100 mt-2 pt-2 flex justify-between">
        <span className="text-slate-500">Total</span>
        <span className="font-semibold">{total}</span>
      </div>
    </div>
  );
};

export function CapacityChart({ data }: CapacityChartProps) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} barSize={24} barCategoryGap="30%">
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis
          dataKey="weekLabel"
          tick={{ fontSize: 12, fill: "#94a3b8" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 12, fill: "#94a3b8" }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f8fafc" }} />
        <Legend
          wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
          formatter={(value) => (
            <span style={{ color: "#64748b" }}>{value}</span>
          )}
        />
        <Bar
          dataKey="fullyBooked"
          name="Fully Booked"
          stackId="a"
          fill="#f43f5e"
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey="partial"
          name="Partially Available"
          stackId="a"
          fill="#fbbf24"
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey="available"
          name="Available"
          stackId="a"
          fill="#34d399"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
