import { Link, useRouterState } from "@tanstack/react-router";
import { Globe2, MessageSquare, Mic } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/explore" as const, label: "Explore", icon: Globe2 },
  { to: "/chat" as const, label: "Chat", icon: MessageSquare },
  { to: "/voice" as const, label: "Voice", icon: Mic },
];

export function SiteHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <Link to="/" className="shrink-0" aria-label="FloatChat home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1" aria-label="Primary">
          {LINKS.map((link) => {
            const active = pathname === link.to;
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                aria-label={link.label}
                className={cn(
                  "inline-flex h-10 items-center justify-center rounded-md px-2.5 text-sm transition-colors duration-150 sm:px-3",
                  active ? "bg-elevated text-fg" : "text-muted hover:text-fg",
                )}
              >
                <Icon className="size-4 sm:hidden" />
                <span className="hidden sm:inline">{link.label}</span>
              </Link>
            );
          })}
          <Button asChild size="sm" className="ml-1 hidden sm:inline-flex">
            <Link to="/chat">Open chat</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
