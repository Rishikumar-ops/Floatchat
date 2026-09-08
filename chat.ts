import { createServerFn } from "@tanstack/react-start";
import { catalogSummary } from "./dataset";
import { narrate, runQuery } from "./query";
import type { ChatTurn, VizPayload } from "./types";

const SYSTEM = `You are FloatChat, a precise oceanographic assistant for ARGO profiling floats.
Use ONLY the provided catalog facts for numbers, coordinates, dates, institutions, and parameters.
If a value is not in the catalog context, say it is not in this catalog — never invent a reading.
Be concise and accessible. Units: °C, PSU, dbar (≈ m), µmol/kg for oxygen.
Name floats by their 7-digit WMO ids. Prefer short paragraphs or tight bullets.
If the user greets you, introduce FloatChat in two sentences and offer example questions.
Do not claim to query live GDAC/NetCDF in this session; this is a curated catalog of 20 floats.`;

export type ChatResponse =
  | { ok: true; text: string; viz: VizPayload }
  | { ok: false; error: string };

export const askFloatChat = createServerFn({ method: "POST" })
  .validator((input: { messages: ChatTurn[]; voice?: boolean }) => {
    const messages = (input.messages ?? []).slice(-10).map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: String(m.content ?? "").slice(0, 4000),
    }));
    return { messages, voice: Boolean(input.voice) };
  })
  .handler(async ({ data }): Promise<ChatResponse> => {
    const lastUser = [...data.messages].reverse().find((m) => m.role === "user");
    const queryText = lastUser?.content ?? "";
    const result = runQuery(queryText);
    const local = narrate(queryText, result);

    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) return { ok: true, text: local, viz: result.viz };

    const context = JSON.stringify({ catalog: catalogSummary(), match: result.compact });
    const voiceHint = data.voice
      ? "\nThe user is on voice. Answer in 4–8 spoken sentences, no markdown, no bullet symbols."
      : "";

    try {
      const res = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "grok-4.5",
          temperature: 0.25,
          max_tokens: data.voice ? 380 : 650,
          messages: [
            { role: "system", content: SYSTEM + voiceHint + "\n\nCATALOG CONTEXT:\n" + context },
            ...data.messages.map((m) => ({ role: m.role, content: m.content })),
          ],
        }),
      });

      if (!res.ok) return { ok: true, text: local, viz: result.viz };

      const body = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = body.choices?.[0]?.message?.content?.trim() || local;
      return { ok: true, text, viz: result.viz };
    } catch {
      return { ok: true, text: local, viz: result.viz };
    }
  });
