"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChatMessage } from "@/components/ui/chat-message";
import { ToolApproval, type ToolApprovalDecision } from "@/components/ui/tool-approval";

const at = (minutes: number) => new Date(2026, 11, 22, 16, 40 + minutes);

const FOLLOW_UP: Record<ToolApprovalDecision, string> = {
  "allow-once": "Deleted 1,204 orders tagged load-test. Real orders from the same day are untouched.",
  "always-allow": "Deleted 1,204 orders tagged load-test. I will run deletes on test data without asking from now on.",
  deny: "Understood. I left the orders in place.",
};

export function ToolApprovalPreview() {
  const [run, setRun] = useState(0);
  const [answer, setAnswer] = useState<ToolApprovalDecision | null>(null);

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <div className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <ChatMessage from="user" author="Dana" time={at(0)}>
          Clean up the orders from yesterday's load test.
        </ChatMessage>
        <ChatMessage author="Atlas" time={at(1)}>
          <p>I checked which orders the load test created.</p>
          <ToolApproval
            tool="search_orders"
            risk="low"
            args={{ tag: "load-test", created: "2026-12-21" }}
            decision="always-allow"
          />
          <p>1,204 orders match, and none of them were paid. This removes them for good:</p>
          <ToolApproval
            key={run}
            tool="run_sql"
            risk="high"
            description="Deletes rows from the production orders table. It cannot be undone."
            args={{
              database: "orders-prod",
              query: "DELETE FROM orders WHERE tag = 'load-test' AND created_at::date = '2026-12-21'",
              estimatedRows: 1204,
            }}
            onDecide={(decision) =>
              new Promise<boolean>((resolve) =>
                setTimeout(() => {
                  setAnswer(decision);
                  resolve(true);
                }, 450),
              )
            }
          />
          {answer ? <p>{FOLLOW_UP[answer]}</p> : null}
        </ChatMessage>
        <ChatMessage author="Atlas" time={at(3)}>
          <p>I can tell the load-test team it is done.</p>
          <ToolApproval
            tool="send_email"
            risk="medium"
            args={{ to: "loadtest@example.com", subject: "Test orders removed" }}
            expired
          />
        </ChatMessage>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="self-center"
        onClick={() => {
          setAnswer(null);
          setRun((value) => value + 1);
        }}
      >
        <RotateCcw aria-hidden="true" className="size-3.5" />
        Ask again
      </Button>
    </div>
  );
}
