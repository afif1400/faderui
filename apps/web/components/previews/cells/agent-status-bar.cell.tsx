"use client";

import { useEffect, useState } from "react";
import { type AgentStatus, AgentStatusBar } from "@/components/ui/agent-status-bar";

export function AgentStatusBarCell() {
  const [status, setStatus] = useState<AgentStatus>("working");
  useEffect(() => {
    if (status === "working") return;
    const timer = setTimeout(() => setStatus("working"), 2400);
    return () => clearTimeout(timer);
  }, [status]);
  return (
    <AgentStatusBar
      size="lg"
      status={status}
      activity={status === "working" ? "Setting the weight" : "1 of 3 changes made"}
      onStop={() => setStatus("stopped")}
    />
  );
}
