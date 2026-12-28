"use client";

import { VoiceInput } from "@/components/ui/voice-input";

export function VoiceInputCell() {
  return <VoiceInput onTranscribe={async () => ""} />;
}
