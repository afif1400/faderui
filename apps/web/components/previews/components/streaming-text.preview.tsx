"use client";

import { Check, Copy, RotateCcw } from "lucide-react";
import { useState } from "react";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import {
  StreamingText,
  type StreamingEffect,
} from "@/components/ui/streaming-text";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";

const SAMPLE_MARKDOWN = `Installed \`switch.tsx\` and scoped **Fader UI** theme tokens into your project.

- Exposes typed actions to \`createAgent()\` without CSS selectors
- Honors \`prefers-reduced-motion\` and the global Speed fader

\`\`\`tsx
<Switch defaultChecked sound />
\`\`\``;

export function StreamingTextPreview() {
  const [effect, setEffect] = useState<StreamingEffect>("blur");
  const [runId, setRunId] = useState(0);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const playConfirm = useSound(confirmSound, { enabled: true });

  const replay = (nextEffect?: StreamingEffect) => {
    if (nextEffect) setEffect(nextEffect);
    setDone(false);
    setRunId((n) => n + 1);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(SAMPLE_MARKDOWN);
    } catch {
      // Clipboard unavailable in restricted contexts.
    }
    setCopied(true);
    playConfirm();
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <SegmentedControl
          size="sm"
          sound
          aria-label="Streaming arrival effect"
          value={effect}
          onValueChange={(next) => {
            if (next) replay(next as StreamingEffect);
          }}
          className="rounded-full p-0.5"
        >
          <SegmentedControlItem value="blur" className="h-6.5 rounded-full px-3 text-[11px]">
            Blur-in
          </SegmentedControlItem>
          <SegmentedControlItem value="fade" className="h-6.5 rounded-full px-3 text-[11px]">
            Fade
          </SegmentedControlItem>
        </SegmentedControl>

        <div className="flex items-center gap-1">
          {done ? (
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-ink-3 transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              {copied ? (
                <Check className="size-3 text-success" aria-hidden="true" />
              ) : (
                <Copy className="size-3" aria-hidden="true" />
              )}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => replay()}
            className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-ink-3 transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            <span>Replay</span>
          </button>
        </div>
      </div>

      <div className="min-h-[11.5rem]">
        <StreamingText
          key={`${effect}-${runId}`}
          sound
          text={SAMPLE_MARKDOWN}
          effect={effect}
          intervalMs={48}
          onComplete={() => setDone(true)}
        />
      </div>
    </div>
  );
}
