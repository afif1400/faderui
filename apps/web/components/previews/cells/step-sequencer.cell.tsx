"use client";

import { StepSequencer } from "@/components/ui/step-sequencer";

export function StepSequencerCell() {
  return (
    <StepSequencer
      aria-label="Beat"
      className="[&_[data-clear]]:hidden"
      steps={8}
      defaultValue={{ kick: "X...X...", clap: "..X...X.", hat: "xxxxxxxx", tom: ".....x.x" }}
      tracks={[
        { id: "kick", name: "Kick" },
        { id: "clap", name: "Clap" },
        { id: "hat", name: "Hat" },
        { id: "tom", name: "Tom" },
      ]}
      sound
    />
  );
}
