"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  visibleWaterfallRows,
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  type WaterfallBarTone,
  WaterfallCell,
  WaterfallColumnHeader,
  type WaterfallData,
  WaterfallHeaderRow,
  WaterfallIndicator,
  WaterfallMark,
  WaterfallRow,
  WaterfallRowHeader,
} from "@/components/ui/waterfall";

const TRACE: WaterfallData = [
  {
    value: "render",
    label: "GET /studio",
    start: 0,
    duration: 860,
    children: [
      { value: "auth", label: "session.verify", start: 18, duration: 92 },
      {
        value: "bundle",
        label: "assets.load",
        start: 120,
        duration: 420,
        children: [
          { value: "tokens", label: "theme.css", start: 132, duration: 110 },
          { value: "script", label: "studio.js", start: 210, duration: 310 },
        ],
      },
      { value: "hydrate", label: "react.hydrate", start: 550, duration: 290 },
    ],
  },
];

const BAR_TONES: Record<string, WaterfallBarTone> = {
  render: "accent",
  auth: "success",
  bundle: "sky",
  tokens: "sky",
  script: "warning",
  hydrate: "accent",
};

const FULL_RANGE: [number, number] = [0, 900];
const ZOOM_RANGES: Array<{ label: string; range: [number, number] }> = [
  { label: "Full", range: FULL_RANGE },
  { label: "0-500 ms", range: [0, 500] },
  { label: "400-900 ms", range: [400, 900] },
];

const MS_FORMAT = {
  style: "unit",
  unit: "millisecond",
  unitDisplay: "narrow",
} as const;

export function WaterfallPreview() {
  const [expanded, setExpanded] = useState<string[]>(["render", "bundle"]);
  const [range, setRange] = useState<[number, number]>(FULL_RANGE);
  const rows = visibleWaterfallRows(TRACE, expanded);

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">Request trace</span>
        <div className="flex items-center gap-1.5">
          {ZOOM_RANGES.map((preset) => (
            <Button
              key={preset.label}
              size="sm"
              variant={
                range[0] === preset.range[0] && range[1] === preset.range[1]
                  ? "primary"
                  : "outline"
              }
              onClick={() => setRange(preset.range)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <Waterfall
        aria-label="Studio page trace"
        items={TRACE}
        columns={3}
        range={range}
        expanded={expanded}
        onExpandedChange={setExpanded}
        format={MS_FORMAT}
        sound
      >
        <WaterfallHeaderRow>
          <WaterfallColumnHeader>Span</WaterfallColumnHeader>
          <WaterfallColumnHeader>Duration</WaterfallColumnHeader>
          <WaterfallColumnHeader aria-label="Timeline">
            <WaterfallAxis maxTicks={4} />
            <WaterfallMark time={550}>FCP</WaterfallMark>
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>

        {rows.map(({ item }) => (
          <WaterfallRow key={item.value} value={item.value}>
            <WaterfallRowHeader>
              {item.children?.length ? <WaterfallIndicator /> : null}
              <span className="truncate">{item.label}</span>
            </WaterfallRowHeader>
            <WaterfallCell>{item.duration} ms</WaterfallCell>
            <WaterfallBar tone={BAR_TONES[item.value] ?? "accent"} />
          </WaterfallRow>
        ))}
      </Waterfall>
    </div>
  );
}
