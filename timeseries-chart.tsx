import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TimeseriesSeries } from "@/lib/argo/types";

const PALETTE = [
  "var(--color-primary)",
  "var(--color-fg)",
  "var(--color-muted)",
  "var(--color-danger)",
];

function mergeSeries(series: TimeseriesSeries[]) {
  const dates = new Set<string>();
  for (const s of series) for (const p of s.points) dates.add(p.date);
  return [...dates].sort().map((date) => {
    const row: Record<string, string | number> = { date };
    for (const s of series) {
      const hit = s.points.find((p) => p.date === date);
      if (hit) row[s.id] = hit.value;
    }
    return row;
  });
}

export function TimeseriesChart({ series }: { series: TimeseriesSeries[] }) {
  if (!series.length) return null;
  const data = mergeSeries(series);
  const unit = series[0]?.parameter === "salinity" ? "PSU" : "°C";

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 6" />
          <XAxis
            dataKey="date"
            stroke="var(--color-faint)"
            tick={{ fill: "var(--color-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "var(--color-border)" }}
            minTickGap={24}
          />
          <YAxis
            stroke="var(--color-faint)"
            tick={{ fill: "var(--color-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "var(--color-border)" }}
            width={42}
            domain={["auto", "auto"]}
          />
          <Tooltip
            contentStyle={{
              background: "var(--color-elevated)",
              border: "1px solid var(--color-border)",
              borderRadius: 12,
              color: "var(--color-fg)",
              fontSize: 12,
            }}
            formatter={(value) => [`${Number(value).toFixed(2)} ${unit}`, ""]}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: "var(--color-muted)" }} />
          {series.map((s, i) => (
            <Line
              key={s.id}
              dataKey={s.id}
              name={s.id}
              type="monotone"
              stroke={PALETTE[i % PALETTE.length]}
              dot={false}
              strokeWidth={2}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
