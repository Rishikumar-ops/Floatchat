import { createServerFn } from "@tanstack/react-start";

function stripForSpeech(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`]/g, "")
    .replace(/\[(.*?)\]\((.*?)\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 720);
}

export const speakText = createServerFn({ method: "POST" })
  .validator((input: { text: string }) => ({
    text: stripForSpeech(String(input.text ?? "")),
  }))
  .handler(async ({ data }) => {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) return { ok: false as const, error: "Voice is not available right now." };
    if (!data.text) return { ok: false as const, error: "Nothing to speak." };

    try {
      const res = await fetch("https://api.x.ai/v1/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          text: data.text,
          voice_id: "eve",
          language: "en",
        }),
      });
      if (!res.ok) {
        return { ok: false as const, error: `Voice service error ${res.status}` };
      }
      const buf = Buffer.from(await res.arrayBuffer());
      return {
        ok: true as const,
        mimeType: res.headers.get("content-type") || "audio/mpeg",
        audioBase64: buf.toString("base64"),
      };
    } catch {
      return { ok: false as const, error: "Could not synthesize speech." };
    }
  });

export const transcribeAudio = createServerFn({ method: "POST" })
  .validator((input: { audioBase64: string; mimeType: string }) => ({
    audioBase64: String(input.audioBase64 ?? "").slice(0, 1_800_000),
    mimeType: String(input.mimeType ?? "audio/webm").slice(0, 80),
  }))
  .handler(async ({ data }) => {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) return { ok: false as const, error: "Transcription is not available." };
    if (!data.audioBase64) return { ok: false as const, error: "Empty recording." };

    try {
      const binary = Buffer.from(data.audioBase64, "base64");
      const form = new FormData();
      const ext = data.mimeType.includes("mp4")
        ? "m4a"
        : data.mimeType.includes("mpeg")
          ? "mp3"
          : data.mimeType.includes("wav")
            ? "wav"
            : "webm";
      form.append(
        "file",
        new Blob([binary], { type: data.mimeType || "audio/webm" }),
        `clip.${ext}`,
      );

      const res = await fetch("https://api.x.ai/v1/stt", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
      });
      if (!res.ok) {
        return { ok: false as const, error: `Transcription error ${res.status}` };
      }
      const body = (await res.json()) as { text?: string };
      const text = body.text?.trim() ?? "";
      if (!text) return { ok: false as const, error: "I could not hear that. Try again." };
      return { ok: true as const, text };
    } catch {
      return { ok: false as const, error: "Could not transcribe audio." };
    }
  });
