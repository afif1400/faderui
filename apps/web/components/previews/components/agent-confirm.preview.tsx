"use client";

import { createAgent } from "@ui-sdk/react/agent";
import { Play, Square } from "lucide-react";
import { useRef, useState } from "react";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { AgentConfirm, createAgentConfirm } from "@/components/ui/agent-confirm";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";

const confirm = createAgentConfirm();

let bridge: ReturnType<typeof createAgent> | undefined;
/** One bridge for the page, made in the browser the first time it is needed. */
function getAgent() {
  bridge ??= createAgent({ allow: confirm.allow });
  return bridge;
}

export function AgentConfirmPreview() {
  const [credits, setCredits] = useState(240);
  const [turn, setTurn] = useState<AbortController | null>(null);
  const recharge = useRef(false);

  const runAgent = async () => {
    const controller = new AbortController();
    setTurn(controller);
    recharge.current = !recharge.current;
    // The switch changes at once. The marked button waits for the person.
    await getAgent().act(
      {
        steps: [
          { ref: "Auto-recharge", action: "setChecked", args: [recharge.current] },
          { ref: "Buy credits", action: "press" },
        ],
      },
      { signal: controller.signal },
    );
    setTurn(null);
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-baseline gap-1.5 text-sm text-muted-foreground">
            <RollingCounter value={credits} />
            credits
          </span>
          <Button
            data-agent-confirm="Charges $20 to your card for 1,000 credits"
            onClick={() => setCredits((current) => current + 1000)}
          >
            Buy credits
          </Button>
        </div>
        <Field layout="horizontal">
          <FieldLabel>Auto-recharge</FieldLabel>
          <Switch onCheckedChange={(checked) => (recharge.current = checked)} />
        </Field>
      </div>

      {turn ? (
        <Button variant="outline" onClick={() => turn.abort()} className="self-center">
          <Square aria-hidden="true" className="size-3 fill-current" />
          Stop the agent
        </Button>
      ) : (
        <Button variant="outline" onClick={() => void runAgent()} className="self-center">
          <Play aria-hidden="true" className="size-3.5" />
          Run the agent
        </Button>
      )}

      <AgentConfirm controller={confirm} />
    </div>
  );
}
