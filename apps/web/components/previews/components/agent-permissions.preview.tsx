"use client";

import { createAgent } from "@ui-sdk/react/agent";
import { Ban, Check, Play, Square } from "lucide-react";
import { useRef, useState } from "react";
import { AgentConfirm, createAgentConfirm } from "@/components/ui/agent-confirm";
import {
  AgentPermissions,
  type AgentPolicy,
  allowFromPolicy,
} from "@/components/ui/agent-permissions";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const LOCATIONS = [
  { value: "Frankfurt", label: "Frankfurt" },
  { value: "Mumbai", label: "Mumbai" },
];

let policy: AgentPolicy = {
  default: "ask",
  rules: { "select:Data center": "allow", "switch:Public access": "deny" },
};

const confirm = createAgentConfirm();
// Read at each step, so a choice counts from the moment it is made.
const allow = allowFromPolicy(() => policy, { ask: confirm.ask });

let bridge: ReturnType<typeof createAgent> | undefined;
/** One bridge for the page, made in the browser the first time it is needed. */
function getAgent() {
  bridge ??= createAgent({ allow });
  return bridge;
}

type Outcome = { name: string; ok: boolean };

export function AgentPermissionsPreview() {
  const panel = useRef<HTMLDivElement>(null);
  const [location, setLocation] = useState<string | null>("Frankfurt");
  const [isPublic, setIsPublic] = useState(false);
  const [backups, setBackups] = useState(false);
  const [turn, setTurn] = useState<AbortController | null>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);

  const runAgent = async () => {
    const controller = new AbortController();
    setTurn(controller);
    setOutcomes([]);
    const steps = [
      {
        ref: "Data center",
        action: "setValue",
        args: [location === "Mumbai" ? "Frankfurt" : "Mumbai"],
      },
      { ref: "Public access", action: "setChecked", args: [!isPublic] },
      { ref: "Daily backups", action: "setChecked", args: [!backups] },
    ];
    for (const step of steps) {
      const { ok } = await getAgent().act({ steps: [step] }, { signal: controller.signal });
      if (controller.signal.aborted) break;
      setOutcomes((current) => [...current, { name: step.ref, ok }]);
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
    setTurn(null);
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div
        ref={panel}
        className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-xs"
      >
        <Field layout="horizontal">
          <FieldLabel>Data center</FieldLabel>
          <Select items={LOCATIONS} value={location} onValueChange={setLocation}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOCATIONS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field layout="horizontal">
          <FieldLabel>Public access</FieldLabel>
          <Switch checked={isPublic} onCheckedChange={setIsPublic} />
        </Field>
        <Field layout="horizontal">
          <FieldLabel>Daily backups</FieldLabel>
          <Switch checked={backups} onCheckedChange={setBackups} />
        </Field>
      </div>

      <AgentPermissions
        agent={getAgent}
        within={() => panel.current}
        defaultPolicy={policy}
        onPolicyChange={(next) => {
          policy = next;
        }}
      />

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
      <output className="flex min-h-5 flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm">
        {outcomes.map(({ name, ok }) => (
          <span key={name} className="flex items-center gap-1.5">
            {ok ? (
              <Check aria-hidden="true" className="size-3.5 text-success" />
            ) : (
              <Ban aria-hidden="true" className="size-3.5 text-destructive" />
            )}
            {name}
            <span className="sr-only">{ok ? " changed." : " refused."}</span>
          </span>
        ))}
      </output>

      <AgentConfirm controller={confirm} />
    </div>
  );
}
