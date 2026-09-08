import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { MessageBody } from "@/components/message-body";
import { VizPanel } from "@/components/viz-panel";
import { Button } from "@/components/ui/button";
import { askFloatChat } from "@/lib/argo/chat";
import { transcribeAudio } from "@/lib/argo/voice";
import { SUGGESTIONS } from "@/lib/argo/dataset";
import { playSpoken } from "@/lib/speak";
import type { VizPayload } from "@/lib/argo/types";
import { cn } from "@/lib/utils";

type Phase = "idle" | "listening" | "thinking" | "speaking";

type Turn = { role: "user" | "assistant"; text: string; viz?: VizPayload };

function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

type Recog = {
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  interimResults: boolean;
  continuous: boolean;
  lang: string;
};

function makeRecognition(): Recog | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => Recog;
    webkitSpeechRecognition?: new () => Recog;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = "en-US";
  rec.interimResults = true;
  rec.continuous = true;
  return rec;
}

export function VoiceStage() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [interim, setInterim] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<Recog | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const finalRef = useRef("");
  const holdRef = useRef(false);

  const lastViz = [...turns].reverse().find((t) => t.viz)?.viz ?? null;

  useEffect(() => {
    return () => {
      recRef.current?.stop();
      mediaRef.current?.state === "recording" && mediaRef.current.stop();
    };
  }, []);

  async function answer(text: string) {
    const content = text.trim();
    if (!content) {
      setPhase("idle");
      setError("I did not catch that. Try again.");
      return;
    }
    setTurns((prev) => [...prev, { role: "user", text: content }]);
    setPhase("thinking");
    setInterim("");
    try {
      const history = [...turns, { role: "user" as const, text: content }];
      const res = await askFloatChat({
        data: {
          voice: true,
          messages: history.map((m) => ({ role: m.role, content: m.text })),
        },
      });
      if (!res.ok) {
        setError(res.error);
        setPhase("idle");
        return;
      }
      setTurns((prev) => [...prev, { role: "assistant", text: res.text, viz: res.viz }]);
      setPhase("speaking");
      try {
        await playSpoken(res.text);
      } catch {
        setError("I answered, but playback failed.");
      }
    } catch {
      setError("Could not reach FloatChat.");
    } finally {
      setPhase("idle");
    }
  }

  async function startListen() {
    if (phase !== "idle") return;
    setError(null);
    setInterim("");
    finalRef.current = "";
    holdRef.current = true;
    setPhase("listening");

    const rec = makeRecognition();
    if (rec) {
      recRef.current = rec;
      rec.onresult = (ev) => {
        let live = "";
        let locked = "";
        for (let i = 0; i < ev.results.length; i++) {
          const piece = ev.results[i];
          if (piece.isFinal) locked += piece[0].transcript;
          else live += piece[0].transcript;
        }
        finalRef.current = locked;
        setInterim((locked + " " + live).trim());
      };
      rec.onerror = () => {
        if (holdRef.current) void startMediaFallback();
      };
      rec.onend = () => {
        if (holdRef.current) {
          try {
            rec.start();
          } catch {
            /* already started */
          }
        }
      };
      try {
        rec.start();
        return;
      } catch {
        /* fall through */
      }
    }
    await startMediaFallback();
  }

  async function startMediaFallback() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : undefined;
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      mediaRef.current = recorder;
      recorder.start();
    } catch {
      setPhase("idle");
      setError("Microphone permission is required for the voicebot.");
    }
  }

  async function stopListen() {
    holdRef.current = false;
    recRef.current?.stop();
    recRef.current = null;

    const spoken = finalRef.current.trim() || interim.trim();
    const recorder = mediaRef.current;
    mediaRef.current = null;

    if (recorder && recorder.state !== "inactive") {
      const blob = await new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          recorder.stream.getTracks().forEach((t) => t.stop());
          resolve(new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" }));
        };
        recorder.stop();
      });
      if (!spoken) {
        setPhase("thinking");
        const audioBase64 = await blobToBase64(blob);
        const tr = await transcribeAudio({
          data: { audioBase64, mimeType: blob.type || "audio/webm" },
        });
        if (!tr.ok) {
          setError(tr.error);
          setPhase("idle");
          return;
        }
        await answer(tr.text);
        return;
      }
    }

    await answer(spoken);
  }

  const label =
    phase === "listening"
      ? "Listening"
      : phase === "thinking"
        ? "Reading the catalog"
        : phase === "speaking"
          ? "Speaking"
          : "Tap to talk";

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="flex min-h-0 flex-col items-center justify-between rounded-xl bg-surface px-5 py-8 shadow-[var(--shadow-border)]">
        <div className="text-center">
          <p className="text-xs font-medium tracking-wide text-muted uppercase">Voicebot</p>
          <h1 className="mt-2 font-display text-3xl tracking-tight text-fg sm:text-4xl">Talk to the ocean</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            Hold the hydrophone, ask a question, and FloatChat answers out loud with the matching chart.
          </p>
        </div>

        <div className="relative my-8 grid place-items-center">
          {phase === "listening" || phase === "speaking" ? (
            <>
              <span className="sonar-ring absolute size-44 rounded-full border border-primary/40" />
              <span className="sonar-ring absolute size-44 rounded-full border border-primary/30 [animation-delay:700ms]" />
            </>
          ) : null}
          <button
            type="button"
            aria-label={label}
            disabled={phase === "thinking" || phase === "speaking"}
            onPointerDown={(e) => {
              e.preventDefault();
              void startListen();
            }}
            onPointerUp={() => {
              if (phase === "listening") void stopListen();
            }}
            onPointerLeave={() => {
              if (phase === "listening") void stopListen();
            }}
            className={cn(
              "relative z-10 grid size-36 place-items-center rounded-full bg-elevated shadow-[var(--shadow-border)] transition-transform duration-150",
              phase === "idle" && "hover:shadow-[var(--shadow-border-hover)] active:scale-[0.96]",
              phase !== "idle" && "bg-primary text-primary-fg",
            )}
          >
            <Mic className="size-8" />
          </button>
        </div>

        <div className="w-full max-w-md text-center">
          <p className="text-sm font-medium text-fg">{label}</p>
          <p className="mt-2 min-h-10 text-sm text-muted">{interim || " "}</p>
          {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
          {turns.length === 0 ? (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.slice(0, 4).map((s) => (
                <button
                  key={s}
                  type="button"
                  className="rounded-full bg-elevated px-3 py-2 text-xs text-muted shadow-[var(--shadow-border)] hover:text-fg"
                  onClick={() => void answer(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-4 max-h-40 space-y-3 overflow-y-auto text-left">
              {turns.slice(-4).map((t, i) => (
                <div key={`${t.role}-${i}`}>
                  <p className="text-[11px] tracking-wide text-faint uppercase">
                    {t.role === "user" ? "You" : "FloatChat"}
                  </p>
                  <MessageBody text={t.text} />
                </div>
              ))}
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="mt-3"
            onClick={() => {
              setTurns([]);
              setError(null);
            }}
          >
            Reset session
          </Button>
        </div>
      </section>
      <VizPanel viz={lastViz} />
    </div>
  );
}
