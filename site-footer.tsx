import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-sm text-muted">
          FloatChat · curated ARGO catalog for conversation, not a live GDAC mirror.
        </p>
        <div className="flex gap-4 text-sm text-muted">
          <Link to="/explore" className="hover:text-fg">
            Explore
          </Link>
          <Link to="/chat" className="hover:text-fg">
            Chat
          </Link>
          <Link to="/voice" className="hover:text-fg">
            Voice
          </Link>
        </div>
      </div>
    </footer>
  );
}
