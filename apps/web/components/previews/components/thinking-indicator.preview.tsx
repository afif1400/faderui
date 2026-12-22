"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChatMessage } from "@/components/ui/chat-message";
import { StreamingText } from "@/components/ui/streaming-text";
import { ThinkingIndicator } from "@/components/ui/thinking-indicator";

const STAGES = [
  { label: "Thinking", at: 0 },
  { label: "Reading 3 invoices", at: 1800 },
  { label: "Comparing line items", at: 4200 },
  { label: "Checking the tax rules for Berlin", at: 6600 },
];
const FIRST_WORDS_AT = 9200;

const REPLY =
  "The difference is VAT. November's invoice charged 19% on the $640 seat add-on, and December's did not, because the add-on moved to your German entity on December 1. The totals are right; only the tax line changed.";

const at = (minutes: number) => new Date(2026, 11, 22, 14, 10 + minutes);

export function ThinkingIndicatorPreview() {
  const [run, setRun] = useState(0);
  const [stage, setStage] = useState(0);
  const [done, setDone] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [finished, setFinished] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const play = useCallback(() => {
    for (const id of timers.current) clearTimeout(id);
    setStage(0);
    setDone(false);
    setFinished(false);
    setStartedAt(Date.now());
    timers.current = [
      ...STAGES.slice(1).map((step, index) => setTimeout(() => setStage(index + 1), step.at)),
      setTimeout(() => setDone(true), FIRST_WORDS_AT),
    ];
  }, []);

  useEffect(() => {
    play();
    const pending = timers;
    return () => {
      for (const id of pending.current) clearTimeout(id);
    };
  }, [play]);

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <div className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <ChatMessage from="user" author="Jonas" time={at(0)}>
          Why is December's invoice $121.60 lower than November's?
        </ChatMessage>
        <ChatMessage author="Ledger" time={at(1)} status={finished ? "sent" : "streaming"}>
          <ThinkingIndicator
            key={run}
            label={STAGES[stage]?.label}
            startedAt={startedAt}
            showElapsedAfter={2500}
            done={done}
          >
            <StreamingText text={REPLY} markdown={false} onComplete={() => setFinished(true)} />
          </ThinkingIndicator>
        </ChatMessage>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="self-center"
        onClick={() => {
          setRun((value) => value + 1);
          play();
        }}
      >
        <RotateCcw aria-hidden="true" className="size-3.5" />
        Replay
      </Button>
    </div>
  );
}
