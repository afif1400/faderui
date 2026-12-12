"use client";

import { useState } from "react";
import { ArtifactSplitView, type ArtifactVersion } from "@/components/ui/artifact-split-view";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

function PreviewControl({ compact }: { compact?: boolean }) {
  const [enabled, setEnabled] = useState(true);
  const [syncs, setSyncs] = useState(3);

  const toggle = (next: boolean) => {
    setEnabled(next);
    setSyncs((n) => n + 1);
  };

  if (compact) {
    return (
      <div className="flex w-full max-w-[14.5rem] items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-xs">
        <Label htmlFor="art-v1" className="text-xs font-medium text-foreground">
          Agent bridge
        </Label>
        <Switch id="art-v1" size="sm" sound checked={enabled} onCheckedChange={toggle} />
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-[15.5rem] flex-col gap-3 rounded-xl border border-border bg-card p-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="art-v2" className="text-xs font-medium text-foreground">
            Agent bridge
          </Label>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full",
                enabled ? "bg-success" : "bg-ink-3",
              )}
            />
            <span>{enabled ? "snapshot() live" : "Paused"}</span>
          </span>
        </div>
        <Switch id="art-v2" size="sm" sound checked={enabled} onCheckedChange={toggle} />
      </div>

      <div className="flex items-center justify-between border-t border-border/70 pt-2.5 font-mono text-[10.5px] text-ink-3 tabular-nums">
        <span>@ui-sdk/react</span>
        <span>{syncs} actions</span>
      </div>
    </div>
  );
}

const VERSIONS: ArtifactVersion[] = [
  {
    id: "v1",
    label: "v1",
    filename: "agent-toggle.tsx",
    code: `import { Switch } from "@/components/ui/switch";

export function AgentToggle() {
  return (
    <Switch defaultChecked sound />
  );
}`,
    preview: <PreviewControl compact />,
  },
  {
    id: "v2",
    label: "v2",
    filename: "agent-toggle.tsx",
    code: `import { useState } from "react";
import { Switch } from "@/components/ui/switch";

// Syncs live state to createAgent()
export function AgentToggle() {
  const [live, setLive] = useState(true);

  return (
    <div className="card">
      <span>{live ? "live" : "paused"}</span>
      <Switch
        checked={live}
        onCheckedChange={setLive}
      />
    </div>
  );
}`,
    preview: <PreviewControl />,
  },
];

export function ArtifactSplitViewPreview() {
  return (
    <div className="w-full max-w-2xl">
      <ArtifactSplitView
        sound
        title="Agent Toggle"
        versions={VERSIONS}
        defaultVersionId="v2"
        defaultMode="split"
        defaultLayout={[58, 42]}
      />
    </div>
  );
}
