"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface ApprovalRatePoint {
  insurer: string;
  value: number;
}

export function InsightsChart({ data }: { data: ApprovalRatePoint[] }) {
  const colors = ["#2563EB", "#1D4ED8", "#1E40AF", "#0F172A"];

  return (
    <div className="h-72 w-full rounded-xl border border-slate-200 bg-white p-3">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="insurer" tick={{ fill: "#334155", fontSize: 12 }} />
          <YAxis domain={[0, 100]} tick={{ fill: "#334155", fontSize: 12 }} unit="%" />
          <Tooltip
            contentStyle={{
              borderRadius: "0.75rem",
              borderColor: "#cbd5e1",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="value" radius={[8, 8, 0, 0]}>
            {data.map((entry, index) => (
              <Cell key={`${entry.insurer}-${entry.value}`} fill={colors[index % colors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
