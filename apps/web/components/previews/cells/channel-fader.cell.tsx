"use client";

import { ChannelFader, ChannelFaderGroup } from "@/components/ui/channel-fader";

export function ChannelFaderCell() {
  return (
    <ChannelFaderGroup aria-label="Mix">
      {[
        ["Kick", -4, 0.62],
        ["Snare", -7, 0.5],
        ["Bass", -9, 0.44],
        ["Keys", -12, 0.36],
        ["Vocal", 0, 0.71],
      ].map(([name, level, meter]) => (
        <ChannelFader key={name} name={name as string} defaultLevel={level as number} meter={meter as number} sound />
      ))}
    </ChannelFaderGroup>
  );
}
