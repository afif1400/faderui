"use client";

import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@/components/ui/scroll-area";

export function ScrollAreaCell() {
  return (
    <ScrollArea fade="vertical" type="always" className="h-40 w-full max-w-60 rounded-xl border border-border bg-card shadow-xs">
      <ScrollAreaViewport role="region" aria-label="Cities">
        <ScrollAreaContent className="divide-y divide-border px-4">
          {["Amsterdam", "Bangalore", "Berlin", "Lagos", "Lisbon", "Mumbai", "Osaka", "Porto", "Seoul", "Tokyo"].map((city) => (
            <p key={city} className="py-2.5 text-sm">
              {city}
            </p>
          ))}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar orientation="vertical">
        <ScrollAreaThumb />
      </ScrollAreaScrollbar>
    </ScrollArea>
  );
}
