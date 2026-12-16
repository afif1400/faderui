"use client";

import { createAgent } from "@ui-sdk/react/agent";
import { Play } from "lucide-react";
import { useRef, useState } from "react";
import { AgentActionLog, allowWithLog, useAgentHistory } from "@/components/ui/agent-action-log";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

const REGIONS = [
  { value: "Frankfurt", label: "Frankfurt" },
  { value: "Mumbai", label: "Mumbai" },
  { value: "Oregon", label: "Oregon" },
];

/** What the model would send. Each turn moves the same controls. */
const TURNS = [
  [
    { ref: "Server location", action: "setValue", args: ["Mumbai"] },
    { ref: "Auto deploy", action: "setChecked", args: [true] },
    { ref: "Flush queue", action: "press" },
    { ref: "Traffic", action: "setValue", args: [80] },
  ],
  [
    { ref: "Traffic", action: "setValue", args: [35] },
    { ref: "Server location", action: "setValue", args: ["Oregon"] },
  ],
];

/** Lets the log see presses. Pass your own rule, such as Agent Confirm's `allow`, to wrap it. */
const allow = allowWithLog();

let bridge: ReturnType<typeof createAgent> | undefined;
/** One bridge for the page, made in the browser the first time it is needed. */
function getAgent() {
  bridge ??= createAgent({ allow });
  return bridge;
}

export function AgentActionLogPreview() {
  const panel = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const [jobs, setJobs] = useState(18);
  const history = useAgentHistory(getAgent, { within: () => panel.current, steps: allow });

  const runAgent = async () => {
    const steps = TURNS[turn.current % TURNS.length] ?? [];
    turn.current += 1;
    for (const step of steps) {
      await getAgent().act({ steps: [step] });
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div ref={panel} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <Field layout="horizontal">
          <FieldLabel>Server location</FieldLabel>
          {/* Each location has a queue of its own. */}
          <Select items={REGIONS} defaultValue="Frankfurt" onValueChange={() => setJobs(18)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REGIONS.map((region) => (
                <SelectItem key={region.value} value={region.value}>
                  {region.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field layout="horizontal">
          <FieldLabel>Auto deploy</FieldLabel>
          <Switch />
        </Field>
        <Field>
          <Slider defaultValue={20} step={5} format={(value) => `${value}%`}>
            <div className="flex items-center justify-between">
              <FieldLabel>Traffic</FieldLabel>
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
          <span className="text-sm text-muted-foreground tabular-nums">{jobs} jobs waiting</span>
          <Button variant="outline" size="sm" onClick={() => setJobs(0)}>
            Flush queue
          </Button>
        </div>
      </div>

      <AgentActionLog history={history} className="h-64" />

      <Button variant="outline" onClick={runAgent} className="self-center">
        <Play aria-hidden="true" className="size-3.5" />
        Run the agent
      </Button>
    </div>
  );
}
