import { speakText } from "@/lib/argo/voice";

function speakWithBrowser(text: string) {
  return new Promise<void>((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 720));
    utterance.rate = 1.02;
    const done = () => {
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, Math.min(18000, 1600 + text.length * 55));
    utterance.onend = done;
    utterance.onerror = done;
    window.speechSynthesis.speak(utterance);
  });
}

export async function playSpoken(text: string) {
  try {
    const result = await speakText({ data: { text } });
    if (result.ok) {
      const src = `data:${result.mimeType};base64,${result.audioBase64}`;
      const audio = new Audio(src);
      await audio.play();
      return audio;
    }
  } catch {
    /* use the browser voice */
  }
  await speakWithBrowser(text);
  return null;
}
