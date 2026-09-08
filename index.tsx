import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Globe2, MessageSquare, Mic } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { OceanMap } from "@/components/ocean-map";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FLOATS, SUGGESTIONS, catalogSummary } from "@/lib/argo/dataset";

export const Route = createFileRoute("/")({ component: Home });

const summary = catalogSummary();

function Home() {
  const pins = FLOATS.map((f) => ({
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
    <AppShell footer>
      <section className="stagger-in grid items-center gap-10 py-6 lg:grid-cols-2 lg:py-10">
        <div>
          <Badge>ARGO · {summary.floatCount}-float catalog</Badge>
          <h1 className="mt-5 font-display text-5xl leading-tight tracking-tight text-fg sm:text-6xl">
            Ask the ocean
            <span className="italic text-muted"> anything.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted sm:text-lg">
            FloatChat is a chatbot and voicebot for ARGO profiling floats. Ask in English, get a
            sourced answer, and watch the map or depth plot move with the question.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/chat">
                Open chatbot
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link to="/voice">
                Open voicebot
                <Mic />
              </Link>
            </Button>
          </div>
          <dl className="mt-8 grid max-w-md grid-cols-3 gap-3">
            {[
              { k: "Floats", v: String(summary.floatCount) },
              { k: "Active", v: String(summary.active) },
              { k: "BGC", v: String(summary.bgc) },
            ].map((s) => (
              <div key={s.k} className="rounded-lg bg-surface px-3 py-2 shadow-[var(--shadow-border)]">
                <dt className="text-xs tracking-wide text-muted uppercase">{s.k}</dt>
                <dd className="font-mono text-lg tabular-nums text-fg">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-elevated shadow-[var(--shadow-border)]">
          <img
            src="/images/hero-float.jpg"
            alt="An ARGO profiling float descending through sunlit water"
            className="aspect-video h-full w-full object-cover"
            crossOrigin="anonymous"
          />
          <div className="absolute inset-x-0 bottom-0 bg-bg/70 px-4 py-3">
            <p className="font-mono text-xs text-muted">APEX platform · 0–2000 dbar cycle</p>
          </div>
        </div>
      </section>

      <section className="py-6">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl tracking-tight text-fg">Live catalog</h2>
            <p className="mt-1 text-sm text-muted">Indian, Pacific, Atlantic, and Southern coverage.</p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/explore">
              Explore map
              <Globe2 />
            </Link>
          </Button>
        </div>
        <OceanMap className="h-72 sm:h-96" floats={pins} />
      </section>

      <section className="grid gap-4 py-10 sm:grid-cols-3">
        {[
          {
            icon: MessageSquare,
            title: "Chatbot",
            body: "Type a region, a WMO id, or a comparison. Answers stay inside the catalog so numbers never drift.",
            to: "/chat" as const,
            cta: "Ask in chat",
          },
          {
            icon: Mic,
            title: "Voicebot",
            body: "Hold to speak. FloatChat transcribes, retrieves the matching floats, and reads the answer back.",
            to: "/voice" as const,
            cta: "Talk to a float",
          },
          {
            icon: Globe2,
            title: "Profiles & maps",
            body: "Every question can return a map, a pressure plot, or a surface time series beside the reply.",
            to: "/explore" as const,
            cta: "Browse floats",
          },
        ].map((f) => (
          <Card key={f.title} className="flex flex-col rounded-2xl p-5">
            <f.icon className="size-5 text-primary" />
            <h3 className="mt-4 font-display text-2xl tracking-tight text-fg">{f.title}</h3>
            <p className="mt-2 flex-1 text-sm text-muted">{f.body}</p>
            <Button asChild variant="ghost" className="mt-5 w-fit px-0 hover:bg-transparent">
              <Link to={f.to}>
                {f.cta}
                <ArrowRight />
              </Link>
            </Button>
          </Card>
        ))}
      </section>

      <section className="grid items-center gap-8 py-8 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl bg-elevated shadow-[var(--shadow-border)]">
          <img
            src="/images/float-surface.jpg"
            alt="An ARGO float antenna at the sea surface"
            className="aspect-[4/3] w-full object-cover"
            crossOrigin="anonymous"
          />
        </div>
        <div>
          <p className="text-xs font-medium tracking-wide text-muted uppercase">How ARGO works</p>
          <h2 className="mt-2 font-display text-3xl tracking-tight text-fg">A ten-day breath.</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Each float drifts at parking depth, then profiles to the surface measuring temperature,
            salinity, and pressure. Some carry biogeochemical sensors. The data are free. The format
            is not. FloatChat is the conversation layer on top.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-fg">
            <li className="flex gap-2">
              <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
              Park near 1000 dbar, profile to 2000 dbar, transmit, repeat.
            </li>
            <li className="flex gap-2">
              <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
              This demo catalog holds {summary.floatCount} floats with realistic profiles — not the
              global GDAC.
            </li>
            <li className="flex gap-2">
              <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
              Numbers in answers are taken from that catalog, then phrased by Grok.
            </li>
          </ul>
        </div>
      </section>

      <section className="py-10">
        <h2 className="font-display text-3xl tracking-tight text-fg">Try a question</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <Link
              key={s}
              to="/chat"
              search={{ q: s }}
              className="rounded-full bg-surface px-4 py-2 text-sm text-muted shadow-[var(--shadow-border)] transition-colors duration-150 hover:text-fg"
            >
              {s}
            </Link>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
