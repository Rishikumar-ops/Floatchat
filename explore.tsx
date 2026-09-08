import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { OceanMap } from "@/components/ocean-map";
import { ProfileChart } from "@/components/profile-chart";
import { Badge } from "@/components/ui/badge";
import { FLOATS } from "@/lib/argo/dataset";
import type { Ocean } from "@/lib/argo/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/explore")({ component: ExplorePage });

const OCEANS: Array<Ocean | "All"> = ["All", "Indian", "Pacific", "Atlantic", "Southern"];

function ExplorePage() {
  const [ocean, setOcean] = useState<Ocean | "All">("All");
  const [selectedId, setSelectedId] = useState<string>(FLOATS[0]?.id ?? "2902754");

  const floats = useMemo(
    () => FLOATS.filter((f) => ocean === "All" || f.ocean === ocean),
    [ocean],
  );
  const selected = floats.find((f) => f.id === selectedId) ?? floats[0] ?? FLOATS[0];

  const pins = floats.map((f) => ({
    id: f.id,
    lat: f.lat,
    lon: f.lon,
    region: f.region,
    ocean: f.ocean,
    status: f.status,
    bgc: f.bgc,
    surfaceTemp: f.surfaceTemp,
    surfaceSalinity: f.surfaceSalinity,
  }));

  return (
    <AppShell wide>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-tight text-fg">Explore floats</h1>
          <p className="mt-1 text-sm text-muted">Filter the catalog, then open a profile.</p>
        </div>
        <div className="flex flex-wrap gap-1">
          {OCEANS.map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOcean(o)}
              className={cn(
                "h-9 rounded-full px-3 text-xs font-medium transition-colors duration-150",
                ocean === o ? "bg-primary text-primary-fg" : "bg-elevated text-muted hover:text-fg",
              )}
            >
              {o}
            </button>
          ))}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)]">
        <OceanMap
          className="h-72 lg:h-auto lg:min-h-[28rem]"
          floats={pins}
          selectedId={selected?.id}
          onSelect={setSelectedId}
        />
        <aside className="flex min-h-0 flex-col gap-3 overflow-y-auto rounded-xl bg-surface p-4 shadow-[var(--shadow-border)]">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-sm text-fg">{selected.id}</p>
                  <p className="text-sm text-muted">{selected.region}</p>
                </div>
                <div className="flex gap-1">
                  {selected.bgc ? <Badge>BGC</Badge> : null}
                  <Badge>{selected.status}</Badge>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-muted">SST</dt>
                  <dd className="font-mono tabular-nums">{selected.surfaceTemp.toFixed(1)} °C</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">SSS</dt>
                  <dd className="font-mono tabular-nums">{selected.surfaceSalinity.toFixed(2)} PSU</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">MLD</dt>
                  <dd className="font-mono tabular-nums">{selected.mixedLayerDepth} m</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Cycles</dt>
                  <dd className="font-mono tabular-nums">{selected.cycles}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Platform</dt>
                  <dd>{selected.platform}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Last cycle</dt>
                  <dd className="font-mono">{selected.lastCycle}</dd>
                </div>
              </dl>
              <ProfileChart
                series={[
                  {
                    id: selected.id,
                    region: selected.region,
                    parameter: "temp",
                    points: selected.profile.map((p) => ({ pressure: p.pressure, value: p.temp })),
                  },
                ]}
              />
            </>
          ) : null}

          <ul className="divide-y divide-border">
            {floats.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(f.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 py-2.5 text-left text-sm",
                    f.id === selected?.id ? "text-fg" : "text-muted hover:text-fg",
                  )}
                >
                  <span className="font-mono">{f.id}</span>
                  <span className="truncate text-xs">{f.region}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </AppShell>
  );
}
