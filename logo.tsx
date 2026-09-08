import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative grid size-8 place-items-center rounded-md bg-elevated shadow-[var(--shadow-border)]",
        className,
      )}
      aria-hidden="true"
    >
      <span className="absolute size-4 rounded-full border border-primary/50" />
      <span className="size-1.5 rounded-full bg-primary" />
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-display text-lg tracking-tight text-fg">FloatChat</span>
    </span>
  );
}
