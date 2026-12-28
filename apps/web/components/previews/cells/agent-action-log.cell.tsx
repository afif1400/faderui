"use client";

import { useMemo } from "react";
import { AgentActionLog, type AgentHistory } from "@/components/ui/agent-action-log";

/** Three changes, as the page's history would hold them. Undoing the agent's marks them as gone. */
function useSampleHistory() {
  return useMemo(() => {
    let entries = [
      { id: "1", ref: "c1", label: "Weight", key: "value", value: 400, previous: 500, source: "agent", reason: "agent" },
      { id: "2", ref: "c2", label: "Size", key: "value", value: 48, previous: 40, source: "pointer", reason: "drag" },
      { id: "3", ref: "c3", label: "Italic", key: "checked", value: true, previous: false, source: "agent", reason: "agent" },
    ] as unknown as ReturnType<AgentHistory["entries"]>;
    const listeners = new Set<() => void>();
    return {
      entries: () => entries,
      position: () => entries.length,
      subscribe: (listener: () => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      seek: async () => [],
      undoSource: async () => {
        entries = entries.map((entry) => (entry.source === "agent" ? { ...entry, reverted: true } : entry)) as typeof entries;
        for (const listener of listeners) listener();
        return [];
      },
    } as unknown as AgentHistory;
  }, []);
}

export function AgentActionLogCell() {
  return <AgentActionLog history={useSampleHistory()} />;
}
