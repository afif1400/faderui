"use client";

import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallCell as Value,
  WaterfallColumnHeader,
  type WaterfallData,
  WaterfallHeaderRow,
  WaterfallRow,
  WaterfallRowHeader,
} from "@/components/ui/waterfall";

const TRACE: WaterfallData = [
  { value: "page", label: "GET /", start: 0, duration: 860 },
  { value: "auth", label: "session", start: 18, duration: 92 },
  { value: "script", label: "studio.js", start: 210, duration: 310 },
  { value: "paint", label: "paint", start: 550, duration: 290 },
];

export function WaterfallCell() {
  return (
    <Waterfall aria-label="Page load" items={TRACE} columns={3} range={[0, 900]}>
      <WaterfallHeaderRow>
        <WaterfallColumnHeader>Span</WaterfallColumnHeader>
        <WaterfallColumnHeader>Time</WaterfallColumnHeader>
        <WaterfallColumnHeader aria-label="Timeline">
          <WaterfallAxis maxTicks={3} />
        </WaterfallColumnHeader>
      </WaterfallHeaderRow>
      {TRACE.map((item, index) => (
        <WaterfallRow key={item.value} value={item.value}>
          <WaterfallRowHeader>{item.label}</WaterfallRowHeader>
          <Value>{item.duration}</Value>
          <WaterfallBar tone={(["accent", "success", "warning", "sky"] as const)[index]} />
        </WaterfallRow>
      ))}
    </Waterfall>
  );
}
