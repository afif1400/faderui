"use client";

import { Globe, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AiPromptInput, type PromptAttachment } from "@/components/ui/ai-prompt-input";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

const INITIAL_FILES: PromptAttachment[] = [
  { id: "switch", name: "switch.tsx", meta: "2.1 KB", kind: "code" },
  { id: "ease", name: "ease.ts", meta: "1.4 KB", kind: "code" },
];

const SUGGESTIONS = [
  "Add spring exit to dialog",
  "Audit axe contrast rules",
  "Wire createAgent() test",
];

export function AiPromptInputPreview() {
  const [value, setValue] = useState("");
  const [attachments, setAttachments] = useState<PromptAttachment[]>(INITIAL_FILES);
  const [status, setStatus] = useState<"idle" | "streaming">("idle");
  const [reasoning, setReasoning] = useState(true);
  const [webSearch, setWebSearch] = useState(false);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playTick = useSound(tickSound, { enabled: true });

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleSubmit = (prompt: string) => {
    setLastPrompt(prompt);
    setValue("");
    setStatus("streaming");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setStatus("idle");
    }, 2000);
  };

  const handleStop = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus("idle");
  };

  const handleAttach = () => {
    setAttachments((prev) => {
      if (prev.length >= 3) return prev;
      return [
        ...prev,
        { id: `spec-${Date.now()}`, name: "agent-spec.md", meta: "840 B", kind: "file" },
      ];
    });
  };

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <AiPromptInput
        sound
        value={value}
        onValueChange={setValue}
        status={status}
        attachments={attachments}
        onAttachClick={handleAttach}
        onRemoveAttachment={(id) =>
          setAttachments((prev) => prev.filter((item) => item.id !== id))
        }
        onSubmit={handleSubmit}
        onStop={handleStop}
        leadingToolbar={
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-pressed={reasoning}
              onClick={() => {
                setReasoning((prev) => !prev);
                playTick({ pitch: reasoning ? 0.92 : 1.08 });
              }}
              className={cn(
                "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                reasoning
                  ? "border-border-strong bg-surface-2 text-foreground"
                  : "border-transparent text-muted-foreground hover:bg-surface-2/70 hover:text-foreground",
              )}
            >
              <Sparkles className="size-3" aria-hidden="true" />
              <span>Think</span>
            </button>
            <button
              type="button"
              aria-pressed={webSearch}
              onClick={() => {
                setWebSearch((prev) => !prev);
                playTick({ pitch: webSearch ? 0.92 : 1.08 });
              }}
              className={cn(
                "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                webSearch
                  ? "border-border-strong bg-surface-2 text-foreground"
                  : "border-transparent text-muted-foreground hover:bg-surface-2/70 hover:text-foreground",
              )}
            >
              <Globe className="size-3" aria-hidden="true" />
              <span>Search</span>
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5">
        {SUGGESTIONS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={status === "streaming"}
            onClick={() => handleSubmit(prompt)}
            className="inline-flex h-7 cursor-pointer items-center rounded-full border border-border bg-background/80 px-2.5 text-[11.5px] text-muted-foreground transition-colors hover:border-border-strong hover:bg-card hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45"
          >
            {prompt}
          </button>
        ))}
      </div>

      {lastPrompt ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card/70 px-3.5 py-2 text-xs">
          <span className="truncate text-foreground">{lastPrompt}</span>
          <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
            {status === "streaming" ? (
              <span className="size-1.5 rounded-full bg-foreground animate-pulse motion-reduce:animate-none" />
            ) : null}
            <span>{status === "streaming" ? "streaming…" : "sent"}</span>
          </span>
        </div>
      ) : null}
    </div>
  );
}
