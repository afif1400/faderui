"use client";

import { LoaderCircle } from "lucide-react";
import { motion } from "motion/react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { AiPromptInput } from "@/components/ui/ai-prompt-input";
import { ChatMessage, type ChatMessageStatus } from "@/components/ui/chat-message";
import { CitationMark, type CitationSource, Citations } from "@/components/ui/citations";
import { CodeBlock, type CodeBlockFile } from "@/components/ui/code-block";
import { Conversation } from "@/components/ui/conversation";
import { MessageActions, type MessageFeedback } from "@/components/ui/message-actions";
import { PromptSuggestions } from "@/components/ui/prompt-suggestions";
import { ReasoningTrace } from "@/components/ui/reasoning-trace";
import { StreamingText } from "@/components/ui/streaming-text";
import { ToolCallCard, ToolCallGroup } from "@/components/ui/tool-call-card";
import { EASE_OUT } from "@/lib/ease";
import { useHighlightedCode } from "@/lib/hooks/use-highlighted-code";

const at = (hours: number, minutes: number, daysAgo = 0) => {
  const date = new Date(2026, 11, 22 - daysAgo, hours, minutes);
  return date;
};

const SOURCES: CitationSource[] = [
  {
    id: "logs",
    title: "Webhook log for charge.succeeded, 02:14 to 02:15",
    site: "Payments logs",
    quote: "02:14:51 delivery 1 timed out after 10 s. 02:15:01 delivery 2 accepted. Both ran createInvoice().",
  },
  {
    id: "handler",
    title: "src/webhooks/charge.ts",
    site: "payments-api",
    quote: "await createInvoice(event.data.object) runs before the event id is stored, so a second delivery is not recognised.",
  },
  {
    id: "rfc",
    title: "RFC 9110: HTTP Semantics, Idempotent Methods",
    url: "https://www.rfc-editor.org/rfc/rfc9110#section-9.2.2",
    quote:
      "A request method is considered idempotent if the intended effect on the server of multiple identical requests with that method is the same as the effect for a single such request.",
  },
];

const ANSWER =
  "The customer was charged once, but invoiced twice. The first webhook delivery timed out after 10 s and the sender tried again. Our handler creates the invoice before it records the event id, so the retry looked new. Webhooks are delivered at least once, so the handler has to be safe to repeat.";

const FIX_TEXT =
  "Record the event id first, inside the same transaction as the invoice. A repeated delivery then finds the id and returns early, so it is answered with 200 and nothing runs twice.\n\nI also raised the handler timeout to 30 s, since the slow call was the tax lookup. Two lines change:";

const FIX_CODE: CodeBlockFile[] = [
  {
    name: "charge.ts",
    language: "ts",
    highlightLines: [4, 5],
    code: `export async function onChargeSucceeded(event: WebhookEvent) {
  await db.transaction(async (tx) => {
    // A repeated delivery finds its id and stops here.
    const fresh = await tx.events.insertIfMissing(event.id);
    if (!fresh) return;
    await createInvoice(tx, event.data.object);
  });
}`,
  },
];

const FOLLOW_UPS = ["Write a test for the retry", "Refund the duplicate invoice", "Who else was affected?", "Open a pull request"];

const REPLIES: Record<string, string> = {
  "Write a test for the retry":
    "Sure. The test sends the same charge.succeeded event twice and checks that one invoice exists and both deliveries got a 200. I will add it next to the handler test.",
  "Refund the duplicate invoice":
    "The duplicate is invoice INV-20418 for $129.00, still unpaid. Voiding it is enough, no refund is needed. Shall I void it?",
  "Who else was affected?":
    "Three customers got a second invoice in the last 30 days, all after a timed-out delivery. None paid the duplicate. I can list them with their invoice numbers.",
  "Open a pull request":
    "Opened a pull request with the transaction change, the longer timeout and the new test. CI is running now.",
};

type Turn = {
  id: string;
  from: "user" | "assistant";
  author: string;
  time: Date;
  text: string;
  status: ChatMessageStatus;
  /** Text that streams in, for replies written during the demo. */
  stream?: boolean;
  body?: (done: boolean) => ReactNode;
};

const EARLIER: Turn[] = [
  {
    id: "e1",
    from: "user",
    author: "Maya",
    time: at(16, 2, 1),
    status: "sent",
    text: "Can you send failed payouts to the on-call channel?",
  },
  {
    id: "e2",
    from: "assistant",
    author: "Atlas",
    time: at(16, 3, 1),
    status: "sent",
    text: "Done. Failed payouts now post to #payments-oncall with the amount, the bank's reason and a link to retry.",
  },
];

export function ConversationPreview() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const wait = useCallback((ms: number, run: () => void) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      run();
    }, ms);
    timers.current.add(id);
  }, []);
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const id of pending) clearTimeout(id);
    };
  }, []);

  const [earlier, setEarlier] = useState<"hidden" | "loading" | "shown">("hidden");
  const [feedback, setFeedback] = useState<MessageFeedback>(null);
  const [run, setRun] = useState(0);
  const [extra, setExtra] = useState<Turn[]>([]);
  const [fixDone, setFixDone] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>("fix");
  const [draft, setDraft] = useState("");
  const code = useHighlightedCode(FIX_CODE);

  const replay = () => {
    for (const id of timers.current) clearTimeout(id);
    timers.current.clear();
    setExtra([]);
    setFixDone(false);
    setStreamingId("fix");
    setRun((value) => value + 1);
  };

  const ask = (prompt: string) => {
    if (streamingId) return;
    const stamp = Date.now();
    const userId = `u${stamp}`;
    const replyId = `r${stamp}`;
    setExtra((turns) => [
      ...turns,
      { id: userId, from: "user", author: "Maya", time: new Date(), status: "sending", text: prompt },
    ]);
    wait(450, () => {
      setExtra((turns) => turns.map((turn) => (turn.id === userId ? { ...turn, status: "sent" } : turn)));
      setStreamingId(replyId);
      setExtra((turns) => [
        ...turns,
        {
          id: replyId,
          from: "assistant",
          author: "Atlas",
          time: new Date(),
          status: "streaming",
          stream: true,
          text:
            REPLIES[prompt] ??
            "Here is where I would start: check the handler's logs for that event id, then compare the two deliveries side by side. I can do that now if you like.",
        },
      ]);
    });
  };

  const finish = (id: string) => {
    if (id === "fix") setFixDone(true);
    setExtra((turns) => turns.map((turn) => (turn.id === id ? { ...turn, status: "sent" } : turn)));
    setStreamingId((current) => (current === id ? null : current));
  };

  const turns: Turn[] = [
    ...(earlier === "shown" ? EARLIER : []),
    {
      id: "q1",
      from: "user",
      author: "Maya",
      time: at(9, 12),
      status: "sent",
      text: "A customer says they were charged twice last night. Can you find out why?",
    },
    {
      id: "a1",
      from: "assistant",
      author: "Atlas",
      time: at(9, 13),
      status: "sent",
      text: ANSWER,
      body: () => (
        <>
          <ReasoningTrace
            durationMs={4200}
            steps={[
              { id: "s1", title: "Find the customer's charges from last night" },
              { id: "s2", title: "Match each charge to its webhook deliveries" },
              { id: "s3", title: "Read the handler that creates invoices" },
            ]}
          />
          <ToolCallGroup>
            <ToolCallCard
              toolName="search_logs"
              summary="charge.succeeded · 2 deliveries"
              durationMs={820}
              args={{ event: "charge.succeeded", customer: "cus_8fQ2", since: "02:00" }}
              result={{ deliveries: 2, firstStatus: "timeout", secondStatus: 200 }}
            />
            <ToolCallCard
              toolName="read_file"
              summary="src/webhooks/charge.ts"
              durationMs={140}
              args={{ path: "src/webhooks/charge.ts", lines: "1-42" }}
              result={{ linesRead: 42 }}
            />
          </ToolCallGroup>
          <Citations sources={SOURCES}>
            <p>
              The customer was charged once, but invoiced twice. The first webhook delivery timed out after 10 s and the
              sender tried again
              <CitationMark source="logs" />. Our handler creates the invoice before it records the event id, so the
              retry looked new
              <CitationMark source="handler" />. Webhooks are delivered at least once, so the handler has to be safe to
              repeat
              <CitationMark source="rfc" />.
            </p>
          </Citations>
        </>
      ),
    },
    {
      id: "q2",
      from: "user",
      author: "Maya",
      time: at(9, 15),
      status: "sent",
      text: "Makes sense. What's the fix?",
    },
    {
      id: "fix",
      from: "assistant",
      author: "Atlas",
      time: at(9, 15),
      status: fixDone ? "sent" : "streaming",
      text: `${FIX_TEXT}\n\n${FIX_CODE[0]?.code ?? ""}`,
      body: (done) => (
        <>
          <StreamingText
            key={`fix-${run}`}
            text={FIX_TEXT}
            intervalMs={28}
            instant={done}
            onComplete={() => finish("fix")}
          />
          {done ? (
            <motion.div
              initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.32, ease: EASE_OUT }}
            >
              <CodeBlock files={code} />
            </motion.div>
          ) : null}
        </>
      ),
    },
    ...extra,
  ];

  const lastReply = [...turns].reverse().find((turn) => turn.from === "assistant");

  return (
    <div className="flex h-[640px] max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-border px-4 sm:px-5">
        <span className="truncate text-sm font-medium text-foreground">Double charge on cus_8fQ2</span>
      </div>

      <Conversation className="min-h-0 flex-1">
        {earlier === "shown" ? null : (
          <div className="flex justify-center">
            <button
              type="button"
              disabled={earlier === "loading"}
              onClick={() => {
                setEarlier("loading");
                wait(700, () => setEarlier("shown"));
              }}
              className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default"
            >
              {earlier === "loading" ? <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" /> : null}
              {earlier === "loading" ? "Loading earlier messages" : "Load earlier messages"}
            </button>
          </div>
        )}
        {turns.map((turn) => {
          const done = turn.status !== "streaming";
          const isLast = turn.id === lastReply?.id;
          return (
            <ChatMessage
              key={turn.id}
              from={turn.from}
              author={turn.author}
              time={turn.time}
              status={turn.status}
              text={turn.text}
              actions={
                turn.from === "assistant" && done ? (
                  <MessageActions
                    copyText={turn.text}
                    feedback={turn.id === "a1" ? feedback : undefined}
                    onFeedbackChange={turn.id === "a1" ? setFeedback : undefined}
                    onRegenerate={isLast && turn.id === "fix" ? async () => replay() : undefined}
                  />
                ) : undefined
              }
            >
              {turn.body ? (
                turn.body(done)
              ) : turn.stream ? (
                <StreamingText text={turn.text} intervalMs={28} instant={done} onComplete={() => finish(turn.id)} />
              ) : (
                turn.text
              )}
              {isLast && done && turn.id === "fix" ? (
                <PromptSuggestions layout="scroll" suggestions={FOLLOW_UPS} onSelect={(prompt) => ask(prompt)} />
              ) : null}
            </ChatMessage>
          );
        })}
      </Conversation>

      <div className="shrink-0 px-3 pb-3 sm:px-4 sm:pb-4">
        <AiPromptInput
          value={draft}
          onValueChange={setDraft}
          labels={{ placeholder: "Reply to Atlas…" }}
          status={streamingId ? "streaming" : "idle"}
          onStop={() => {
            if (streamingId) finish(streamingId);
          }}
          onSubmit={(value) => {
            setDraft("");
            ask(value);
          }}
        />
      </div>
    </div>
  );
}
