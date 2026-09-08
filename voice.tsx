import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { VoiceStage } from "@/components/voice-stage";

export const Route = createFileRoute("/voice")({ component: VoicePage });

function VoicePage() {
  return (
    <AppShell wide>
      <VoiceStage />
    </AppShell>
  );
}
