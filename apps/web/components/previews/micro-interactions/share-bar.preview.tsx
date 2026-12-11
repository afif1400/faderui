"use client";

import { ShareBar } from "@/components/micro/share-bar";

export function ShareBarPreview() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ShareBar
        url="https://example.com/posts/motion-language"
        title="Fader UI motion language"
        sound
      />
    </div>
  );
}
