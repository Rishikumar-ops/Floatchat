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
import type { ProfileSeries } from "@/lib/argo/types";

const PALETTE = [
  "var(--color-primary)",
  "var(--color-fg)",
  "var(--color-muted)",
  "var(--color-danger)",
];

function mergeSeries(series: ProfileSeries[]) {
  const pressures = new Set<number>();
  for (const s of series) for (const p of s.points) pressures.add(p.pressure);
  return [...pressures]
    .sort((a, b) => a - b)
    .map((pressure) => {
      const row: Record<string, number> = { pressure };
      for (const s of series) {
        const hit = s.points.find((p) => p.pressure === pressure);
        if (hit) row[s.id] = hit.value;
      }
      return row;
    });
}

export function ProfileChart({ series }: { series: ProfileSeries[] }) {
  if (!series.length) return null;
  const data = mergeSeries(series);
  const unit =
    series[0]?.parameter === "salinity"
      ? "PSU"
      : series[0]?.parameter === "oxygen"
        ? "µmol/kg"
        : "°C";

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 6" />
          <XAxis
            type="number"
            domain={["auto", "auto"]}
            stroke="var(--color-faint)"
            tick={{ fill: "var(--color-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "var(--color-border)" }}
            label={{
              value: unit,
              position: "insideBottomRight",
              fill: "var(--color-muted)",
              fontSize: 11,
            }}
          />
          <YAxis
            dataKey="pressure"
            type="number"
            reversed
            domain={[0, 2000]}
            stroke="var(--color-faint)"
            tick={{ fill: "var(--color-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "var(--color-border)" }}
            width={48}
            label={{
              value: "dbar",
              angle: -90,
              position: "insideLeft",
              fill: "var(--color-muted)",
              fontSize: 11,
            }}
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
            labelFormatter={(label) => `${label} dbar`}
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
