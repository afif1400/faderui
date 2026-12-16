"use client";

import { type AgentStep, createAgent } from "@ui-sdk/react/agent";
import { Play } from "lucide-react";
import { useEffect, useState } from "react";
import { AgentCursor, allowWithCursor } from "@/components/ui/agent-cursor";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

type Agent = ReturnType<typeof createAgent>;

const REGIONS = [
  { value: "us", label: "North America" },
  { value: "eu", label: "Europe" },
  { value: "apac", label: "Asia Pacific" },
];

// What a model would send. Each press of the button plays the next turn.
const TURNS: AgentStep[][] = [
  [
    { ref: "Region", action: "setValue", args: ["Europe"] },
    { ref: "Deploy previews", action: "setChecked", args: [true] },
    { ref: "Memory limit", action: "setValue", args: [768] },
    { ref: "Clear cache", action: "press" },
  ],
  [
    { ref: "Memory limit", action: "setValue", args: [256] },
    { ref: "Deploy previews", action: "setChecked", args: [false] },
    { ref: "Region", action: "setValue", args: ["North America"] },
  ],
];

/**
 * Runs before each step, so a short wait here lets a person follow along, longer
 * before a press. A step marked `data-agent-confirm` is refused. The wrapper lets
 * the cursor see presses.
 */
const allow = allowWithCursor(
  ({ action, confirm }) =>
    new Promise((resolve) => setTimeout(() => resolve(!confirm), action === "press" ? 1600 : 750)),
);

let bridge: Agent | null = null;

/** One bridge for the page. */
function getAgent() {
  bridge ??= createAgent({ allow });
  return bridge;
}

export function AgentCursorPreview() {
  const [agent, setAgent] = useState<Agent | null>(null);
  const [turn, setTurn] = useState(0);
  const [cache, setCache] = useState(312);

  useEffect(() => setAgent(getAgent()), []);

  const run = async () => {
    const steps = TURNS[turn % TURNS.length] ?? [];
    setTurn(turn + 1);
    await agent?.act({ steps });
  };

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-5">
      <AgentCursor agent={agent} steps={allow} />

      <div className="flex w-full flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <Field>
          <FieldLabel>Region</FieldLabel>
          {/* Each region keeps a cache of its own. */}
          <Select items={REGIONS} defaultValue="us" onValueChange={() => setCache(312)}>
            <SelectTrigger />
            <SelectContent>
              {REGIONS.map((region) => (
                <SelectItem key={region.value} value={region.value}>
                  {region.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <Slider defaultValue={256} min={128} max={1024} step={128} format={(value) => `${value} MB`}>
            <div className="flex items-center justify-between">
              <FieldLabel>Memory limit</FieldLabel>
              <SliderValue />
            </div>
            <SliderControl>
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb />
              </SliderTrack>
            </SliderControl>
          </Slider>
        </Field>

        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="agent-cursor-previews">Deploy previews</Label>
          <Switch id="agent-cursor-previews" />
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-sm text-muted-foreground tabular-nums">{cache} MB cached</span>
          <Button variant="outline" size="sm" onClick={() => setCache(0)}>
            Clear cache
          </Button>
        </div>
      </div>

      <Button variant="outline" onClick={run}>
        <Play aria-hidden="true" className="size-3.5 fill-current group-data-[pending]/button:hidden" />
        Run the agent
      </Button>
    </div>
  );
}
