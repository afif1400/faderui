"use client";

import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@/components/ui/scroll-area";

const RELEASES = Array.from({ length: 18 }, (_, index) => ({
  version: `v1.${18 - index}.0`,
  summary:
    index % 3 === 0
      ? "Added spring motion tokens and reduced-motion polish."
      : index % 3 === 1
        ? "Refined focus outlines and keyboard roving support."
        : "Published accessible primitives with agent actions.",
}));

export function ScrollAreaPreview() {
  return (
    <ScrollArea
      fade="vertical"
      type="hover"
      className="h-56 w-full max-w-sm rounded-xl border border-border bg-card shadow-xs"
    >
      <ScrollAreaViewport role="region" aria-label="Release history">
        <ScrollAreaContent className="divide-y divide-border px-4 py-2">
          {RELEASES.map((release) => (
            <div key={release.version} className="py-2.5">
              <p className="text-xs font-semibold tabular-nums text-foreground">
                {release.version}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {release.summary}
              </p>
            </div>
          ))}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar orientation="vertical">
        <ScrollAreaThumb />
      </ScrollAreaScrollbar>
    </ScrollArea>
  );
}
