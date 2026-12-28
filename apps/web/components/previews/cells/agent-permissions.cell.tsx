"use client";

import { AgentPermissions, type AgentPermissionsBridge } from "@/components/ui/agent-permissions";

const CONTROLS = [
  { ref: "c1", component: "slider", label: "Weight", value: 400, actions: ["setValue"] },
  { ref: "c3", component: "button", label: "Delete", actions: ["press"] },
];

const CONTROLS_BRIDGE = { snapshot: () => CONTROLS, subscribe: () => () => undefined } as unknown as AgentPermissionsBridge;

export function AgentPermissionsCell() {
  return (
    <AgentPermissions
      agent={CONTROLS_BRIDGE}
      defaultPolicy={{ default: "ask", rules: { "slider:Weight": "allow", "button:Delete": "deny" } }}
    />
  );
}
