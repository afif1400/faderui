"use client";

import { type AgentAction, type AgentStep, createAgent } from "@ui-sdk/react/agent";
import { Play } from "lucide-react";
import { useRef, useState } from "react";
import { type AgentStatus, AgentStatusBar } from "@/components/ui/agent-status-bar";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

const PLANS = [
  { value: "starter", label: "Starter" },
  { value: "pro", label: "Pro" },
];

// What a model would send, and what the bar says before each step.
const TURNS: { steps: AgentStep[]; says: Record<string, string> }[] = [
  {
    steps: [
      { ref: "Plan", action: "setValue", args: ["Pro"] },
      { ref: "Audit log", action: "setChecked", args: [true] },
      { ref: "Seats", action: "setValue", args: [12] },
    ],
    says: {
      Plan: "Switching to the Pro plan",
      "Audit log": "Turning on the audit log",
      Seats: "Add 8 seats?",
    },
  },
  {
    steps: [
      { ref: "Audit log", action: "setChecked", args: [false] },
      { ref: "Seats", action: "setValue", args: [4] },
      { ref: "Plan", action: "setValue", args: ["Starter"] },
    ],
    says: {
      "Audit log": "Turning off the audit log",
      Seats: "Drop 8 seats?",
      Plan: "Switching to the Starter plan",
    },
  },
];

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function AgentStatusBarPreview() {
  const [status, setStatus] = useState<AgentStatus>("idle");
  const [activity, setActivity] = useState<string>();
  const agent = useRef<ReturnType<typeof createAgent> | null>(null);
  const controller = useRef<AbortController | null>(null);
  const approve = useRef<(() => void) | null>(null);
  const turn = useRef(0);

  // Runs before each step. A step marked `data-agent-confirm` waits for the
  // person; `signal` aborts when they press Stop.
  const allow = async (step: AgentAction, { signal }: { signal: AbortSignal }) => {
    setActivity(TURNS[turn.current]?.says[step.label ?? ""]);
    if (!step.confirm) {
      setStatus("working");
      await pause(1400);
      return !signal.aborted;
    }
    setStatus("waiting");
    return new Promise<boolean>((resolve) => {
      approve.current = () => resolve(true);
      signal.addEventListener("abort", () => resolve(false));
    });
  };

  const run = async () => {
    const steps = TURNS[turn.current]?.steps ?? [];
    agent.current ??= createAgent({ allow });
    controller.current = new AbortController();
    setStatus("working");
    const result = await agent.current.act({ steps }, { signal: controller.current.signal });
    setStatus(result.ok ? "done" : "stopped");
    setActivity(`${result.steps.length} of ${steps.length} changes made`);
    if (result.ok) turn.current = (turn.current + 1) % TURNS.length;
  };

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-5">
      <AgentStatusBar status={status} activity={activity} onStop={() => controller.current?.abort()} showElapsed>
        {status === "waiting" ? (
          <Button variant="outline" size="sm" className="h-7 px-3" onClick={() => approve.current?.()}>
            Approve
          </Button>
        ) : null}
      </AgentStatusBar>

      <div className="flex w-full flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <Field>
          <FieldLabel>Plan</FieldLabel>
          <Select items={PLANS} defaultValue="starter">
            <SelectTrigger />
            <SelectContent>
              {PLANS.map((plan) => (
                <SelectItem key={plan.value} value={plan.value}>
                  {plan.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field data-agent-confirm="Changes what the team pays each month">
          <Slider defaultValue={4} min={1} max={20}>
            <div className="flex items-center justify-between">
              <FieldLabel>Seats</FieldLabel>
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
          <Label htmlFor="agent-status-audit">Audit log</Label>
          <Switch id="agent-status-audit" />
        </div>
      </div>

      <Button variant="outline" onClick={run}>
        <Play aria-hidden="true" className="size-3.5 fill-current group-data-[pending]/button:hidden" />
        Run the agent
      </Button>
    </div>
  );
}
