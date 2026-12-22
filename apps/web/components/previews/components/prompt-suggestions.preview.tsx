"use client";

import { ChartLine, FileText, GitCompare, RotateCcw, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChatMessage } from "@/components/ui/chat-message";
import { type PromptSuggestion, PromptSuggestions } from "@/components/ui/prompt-suggestions";
import { StreamingText } from "@/components/ui/streaming-text";

const STARTERS: PromptSuggestion[] = [
  {
    id: "churn",
    label: "Why did churn rise in March?",
    prompt: "Why did churn rise in March? Break it down by plan.",
    icon: <ChartLine />,
  },
  { id: "notes", label: "Draft release notes", prompt: "Draft release notes for v2.4 from the merged pull requests.", icon: <FileText /> },
  { id: "plans", label: "Compare Team and Scale plans", icon: <GitCompare /> },
  { id: "ideas", label: "Ideas for the onboarding email", icon: <Sparkles /> },
];

const REPLIES: Record<string, string> = {
  churn:
    "Most of the rise came from the Starter plan: 61 of the 84 cancellations followed the price change on March 4. Team and Scale stayed flat.",
  notes:
    "v2.4 adds saved filters, faster CSV export and a fix for duplicate webhook deliveries. I grouped 23 pull requests under those three headings.",
  plans:
    "Team covers up to 25 seats with shared workspaces. Scale adds SSO, audit logs and a 99.9% uptime commitment, and is billed yearly.",
  ideas:
    "Lead with the one task people finish in their first five minutes, then show the next step. Keep it to a single button.",
};

const FOLLOW_UPS: Record<string, string[]> = {
  churn: ["Show it as a chart", "Which accounts left?", "Compare with February", "Draft a win-back email"],
  notes: ["Make it shorter", "Add the breaking changes", "Write it for customers", "List the authors"],
  plans: ["Which one fits 40 seats?", "Show the yearly price", "What does SSO need?", "Is there a trial?"],
  ideas: ["Write the subject line", "Make it friendlier", "Add a second version", "Suggest a send time"],
};

export function PromptSuggestionsPreview() {
  const [asked, setAsked] = useState<{ id: string; prompt: string; follow?: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="flex w-full max-w-lg flex-col gap-5 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6">
      {asked ? (
        <div className="flex flex-col gap-4">
          <ChatMessage from="user" author="You" text={asked.prompt}>
            {asked.prompt}
          </ChatMessage>
          <ChatMessage author="Atlas" text={REPLIES[asked.id]}>
            <StreamingText key={asked.id} text={REPLIES[asked.id] ?? ""} />
          </ChatMessage>
          {asked.follow ? (
            <ChatMessage from="user" author="You" text={asked.follow}>
              {asked.follow}
            </ChatMessage>
          ) : null}
          <div className="flex min-w-0 items-center gap-2">
            <PromptSuggestions
              className="flex-1"
              layout="scroll"
              sound
              suggestions={FOLLOW_UPS[asked.id] ?? []}
              onSelect={(prompt) => setAsked((current) => (current ? { ...current, follow: prompt } : current))}
            />
            <button
              type="button"
              aria-label="Start over"
              title="Start over"
              onClick={() => setAsked(null)}
              className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <h3 className="text-balance text-lg font-medium tracking-tight text-foreground">
            What should we look at today?
          </h3>
          <PromptSuggestions
            sound
            suggestions={STARTERS}
            onSelect={(prompt, suggestion) => {
              // Let the pill lift away before the conversation replaces the row.
              clearTimeout(timer.current);
              timer.current = setTimeout(() => setAsked({ id: suggestion.id, prompt }), 260);
            }}
          />
        </div>
      )}
    </div>
  );
}
