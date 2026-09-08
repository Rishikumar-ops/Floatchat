import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { cn } from "@/lib/utils";

export function AppShell({
  children,
  footer = false,
  wide = false,
}: {
  children: ReactNode;
  footer?: boolean;
  wide?: boolean;
}) {
  return (
    <div className={cn("flex min-h-dvh flex-col bg-bg", !footer && "h-dvh overflow-hidden")}>
      <SiteHeader />
      <main
        className={cn(
          "mx-auto flex w-full flex-1 flex-col px-4 py-4 sm:px-6 sm:py-6",
          wide ? "max-w-7xl" : "max-w-6xl",
          !footer && "min-h-0",
        )}
      >
        {children}
      </main>
      {footer ? <SiteFooter /> : null}
    </div>
  );
}
