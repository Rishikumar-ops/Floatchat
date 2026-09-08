import { useEffect, useState, type ComponentType } from "react";
import type { FloatPin } from "@/lib/argo/types";
import { cn } from "@/lib/utils";

type InnerProps = {
  floats: FloatPin[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
};

export function OceanMap({
  floats,
  selectedId,
  onSelect,
  className,
}: InnerProps & { className?: string }) {
  const [Inner, setInner] = useState<ComponentType<InnerProps> | null>(null);

  useEffect(() => {
    let alive = true;
    void import("./ocean-map-inner").then((mod) => {
      if (alive) setInner(() => mod.OceanMapInner);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-elevated", className)}>
      {Inner ? (
        <Inner floats={floats} selectedId={selectedId} onSelect={onSelect} />
      ) : (
        <div className="chart-grid flex h-full min-h-64 items-center justify-center text-sm text-muted">
          Loading chart…
        </div>
      )}
    </div>
  );
}
