import { useEffect, useRef, useState } from "react";
import { ArrowUp, RotateCcw, Volume2 } from "lucide-react";
import { MessageBody } from "@/components/message-body";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { VizPanel } from "@/components/viz-panel";
import { askFloatChat } from "@/lib/argo/chat";
import { SUGGESTIONS } from "@/lib/argo/dataset";
import { playSpoken } from "@/lib/speak";
import type { VizPayload } from "@/lib/argo/types";
import { cn } from "@/lib/utils";

type Msg = {
  id: string;
  role: "user" | "assistant";
  text: string;
  viz?: VizPayload;
};

function loadThread(key: string): Msg[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Msg[];
    return Array.isArray(parsed) ? parsed.slice(-30) : [];
  } catch {
    return [];
  }
}

export function ChatWorkspace({
  storageKey,
  initialQuery,
}: {
  storageKey: string;
  initialQuery?: string;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const booted = useRef(false);

  useEffect(() => {
    const saved = loadThread(storageKey);
    setMessages(saved);
    if (!booted.current && initialQuery) {
      booted.current = true;
      void submit(saved, initialQuery);
    } else {
      booted.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    if (messages.length) localStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)));
  }, [messages, storageKey]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const lastViz = [...messages].reverse().find((m) => m.viz)?.viz ?? null;

  async function submit(base: Msg[], text: string) {
    const content = text.trim();
    if (!content || busy) return;
    setDraft("");
    setError(null);
    const user: Msg = { id: crypto.randomUUID(), role: "user", text: content };
    const next = [...base, user];
    setMessages(next);
    setBusy(true);
    try {
      const res = await askFloatChat({
        data: {
          messages: next.map((m) => ({ role: m.role, content: m.text })),
        },
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "assistant", text: res.text, viz: res.viz },
      ]);
    } catch {
      setError("Could not reach FloatChat. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function speak(msg: Msg) {
    if (speakingId) return;
    setSpeakingId(msg.id);
    try {
      await playSpoken(msg.text);
    } catch {
      setError("Voice playback is unavailable.");
    } finally {
      setSpeakingId(null);
    }
  }

  function reset() {
    setMessages([]);
    localStorage.removeItem(storageKey);
    setError(null);
  }

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="flex min-h-0 flex-col rounded-xl bg-surface shadow-[var(--shadow-border)]">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div>
            <p className="text-sm font-medium text-fg">Conversation</p>
            <p className="text-xs text-muted">Natural language over a 20-float catalog</p>
          </div>
          <Button variant="ghost" size="sm" onClick={reset} aria-label="Clear conversation">
            <RotateCcw />
            Clear
          </Button>
        </div>

        <div ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-end gap-4">
              <div>
                <h2 className="font-display text-3xl tracking-tight text-fg">Ask a float.</h2>
                <p className="mt-2 max-w-md text-sm text-muted">
                  Temperature, salinity, oxygen, maps, and depth profiles — from a question in plain English.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void submit(messages, s)}
                    className="rounded-full bg-elevated px-3 py-2 text-left text-xs text-muted shadow-[var(--shadow-border)] transition-colors duration-150 hover:text-fg"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <article
                key={m.id}
                className={cn("max-w-xl", m.role === "user" ? "ml-auto" : "mr-auto")}
              >
                <p className="mb-1 text-xs tracking-wide text-faint uppercase">
                  {m.role === "user" ? "You" : "FloatChat"}
                </p>
                <div
                  className={cn(
                    "rounded-lg px-3.5 py-3",
                    m.role === "user" ? "bg-elevated text-fg" : "bg-bg shadow-[var(--shadow-border)]",
                  )}
                >
                  <MessageBody text={m.text} />
                </div>
                {m.role === "assistant" ? (
                  <button
                    type="button"
                    onClick={() => void speak(m)}
                    className="mt-1 inline-flex h-9 items-center gap-1.5 px-1 text-xs text-muted hover:text-fg"
                    disabled={speakingId === m.id}
                  >
                    <Volume2 className="size-3.5" />
                    {speakingId === m.id ? "Speaking…" : "Listen"}
                  </button>
                ) : null}
              </article>
            ))
          )}
          {busy ? (
            <p className="text-sm text-muted">
              <span className="mr-2 inline-block size-2 rounded-full bg-primary align-middle" />
              Reading the catalog…
            </p>
          ) : null}
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </div>

        <form
          className="border-t border-border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(messages, draft);
          }}
        >
          <div className="flex items-end gap-2 rounded-lg bg-elevated p-2 shadow-[var(--shadow-border)]">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask about a region, a WMO id, or a profile…"
              rows={2}
              className="min-h-12 border-0 bg-transparent shadow-none focus-visible:ring-0"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void submit(messages, draft);
                }
              }}
            />
            <Button type="submit" size="icon" disabled={busy || !draft.trim()} aria-label="Send">
              <ArrowUp />
            </Button>
          </div>
        </form>
      </section>

      <VizPanel viz={lastViz} />
    </div>
  );
}
