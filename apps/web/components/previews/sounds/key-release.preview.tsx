"use client";

import { Volume2 } from "lucide-react";
import { useSound } from "@/lib/sound";
import { keyReleaseSound } from "@/lib/sounds/key-release";

export function KeyReleaseSoundPreview() {
  const play = useSound(keyReleaseSound);

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <button
        type="button"
        onClick={() => play()}
        className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-xs transition-[background-color,scale] hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.97] motion-reduce:active:scale-100"
      >
        <Volume2 className="size-4 text-fader-accent" aria-hidden="true" />
        Play key release
      </button>
      <button
        type="button"
        onClick={() => play({ pitch: 1.15 })}
        className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Brisk return
      </button>
    </div>
  );
}
