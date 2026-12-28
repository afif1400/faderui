"use client";

import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Still } from "./still";

export function AgentConfirmCell() {
  return (
    <Still>
      <div className="w-full rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-fader-accent text-fader-accent-foreground">
            <Bot className="size-4" />
          </span>
          <p className="self-center text-sm leading-5 font-medium">The agent wants to press “Publish”</p>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline">Deny</Button>
          <Button>Allow</Button>
        </div>
      </div>
    </Still>
  );
}
