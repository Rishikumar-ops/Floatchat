import { useEffect } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import type { FloatPin } from "@/lib/argo/types";
import "leaflet/dist/leaflet.css";

function token(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function Fit({ positions }: { positions: [number, number][] }) {
  const map = useMap();
  const key = positions.map((p) => p.join(",")).join("|");
  useEffect(() => {
    if (positions.length === 0) return;
    if (positions.length === 1) {
      map.setView(positions[0], 5);
      return;
    }
    map.fitBounds(positions, { padding: [32, 32], maxZoom: 5 });
    // key captures the coordinate set
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

export function OceanMapInner({
  floats,
  selectedId,
  onSelect,
}: {
  floats: FloatPin[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const positions = floats.map((f) => [f.lat, f.lon] as [number, number]);
  const center = positions[0] ?? ([8, 70] as [number, number]);
  const primary = token("--color-primary", "#4ea8a4");
  const fg = token("--color-fg", "#e7f0f3");
  const faint = token("--color-faint", "#5d7380");

  return (
    <MapContainer
      center={center}
      zoom={3}
      className="h-full w-full rounded-[inherit]"
      scrollWheelZoom
      attributionControl
    >
      <TileLayer
        attribution="&copy; OSM &copy; CARTO"
        url="https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png"
      />
      <Fit positions={positions} />
      {floats.map((f) => {
        const selected = f.id === selectedId;
        return (
          <CircleMarker
            key={f.id}
            center={[f.lat, f.lon]}
            radius={selected ? 9 : 5}
            pathOptions={{
              color: selected ? fg : primary,
              fillColor: f.status === "inactive" ? faint : primary,
              fillOpacity: selected ? 0.95 : 0.8,
              weight: selected ? 2 : 1,
            }}
            eventHandlers={{
              click: () => onSelect?.(f.id),
            }}
          >
            <Popup>
              <div className="min-w-36">
                <p className="font-mono text-xs tracking-wide">{f.id}</p>
                <p className="mt-1 text-xs text-muted">{f.region}</p>
                <p className="mt-2 font-mono text-xs tabular-nums">
                  {f.surfaceTemp.toFixed(1)} °C · {f.surfaceSalinity.toFixed(2)} PSU
                </p>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
