import { OceanMap } from "@/components/ocean-map";
import { ProfileChart } from "@/components/profile-chart";
import { TimeseriesChart } from "@/components/timeseries-chart";
import type { VizPayload } from "@/lib/argo/types";

export function VizPanel({
  viz,
  selectedId,
  onSelect,
}: {
  viz: VizPayload | null;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  if (!viz) {
    return (
      <div className="flex h-full min-h-64 flex-col justify-end rounded-xl bg-surface p-5 shadow-[var(--shadow-border)]">
        <p className="font-display text-2xl tracking-tight text-fg">A chart appears when you ask.</p>
        <p className="mt-2 max-w-sm text-sm text-muted">
          Maps, depth profiles, and surface time series follow the last question — never a made-up reading.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 rounded-xl bg-surface p-4 shadow-[var(--shadow-border)] sm:p-5">
      <div>
        <p className="text-xs font-medium tracking-wide text-muted uppercase">{viz.kind}</p>
        <h2 className="mt-1 font-display text-2xl tracking-tight text-fg">{viz.title}</h2>
        {viz.subtitle ? <p className="mt-1 text-sm text-muted">{viz.subtitle}</p> : null}
      </div>

      {viz.stats && viz.stats.length > 0 ? (
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {viz.stats.map((s) => (
            <div key={s.label} className="rounded-lg bg-elevated px-3 py-2 shadow-[var(--shadow-border)]">
              <dt className="text-[11px] tracking-wide text-muted uppercase">{s.label}</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-fg">{s.value}</dd>
              {s.hint ? <p className="text-[11px] text-faint">{s.hint}</p> : null}
            </div>
          ))}
        </dl>
      ) : null}

      {(viz.kind === "map" || viz.kind === "stats" || viz.floats.length > 1) && (
        <OceanMap
          className="h-56 sm:h-72"
          floats={viz.floats}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      )}

      {viz.profile && viz.profile.length > 0 && (viz.kind === "profile" || viz.kind === "stats") ? (
        <ProfileChart series={viz.profile} />
      ) : null}

      {viz.timeseries && viz.timeseries.length > 0 ? <TimeseriesChart series={viz.timeseries} /> : null}
    </div>
  );
}
