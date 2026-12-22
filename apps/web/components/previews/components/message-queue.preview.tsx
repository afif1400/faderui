"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AiPromptInput } from "@/components/ui/ai-prompt-input";
import { Button } from "@/components/ui/button";
import { ChatMessage } from "@/components/ui/chat-message";
import { Conversation } from "@/components/ui/conversation";
import { MessageQueue, type QueuedMessage } from "@/components/ui/message-queue";
import { StreamingText } from "@/components/ui/streaming-text";
import { ThinkingIndicator } from "@/components/ui/thinking-indicator";

type Turn = {
  id: string;
  from: "user" | "assistant";
  text: string;
  /** For a person's message: whether the agent has taken it up. */
  answered?: boolean;
  /** For a reply: what the agent says it is doing before the first words. */
  label?: string;
  done?: boolean;
};

const ASK = "Draft the release notes for v2.4 from this week's merged pull requests.";

const REPLIES: Record<string, { label: string; text: string }> = {
  [ASK]: {
    label: "Reading 14 pull requests",
    text: "Here is a draft. Version 2.4 adds saved filters, CSV export for every table and faster search on large workspaces. It fixes the timezone bug in scheduled reports and the sidebar flicker in Safari. Admins can now require two-factor sign-in for their whole team.",
  },
  "Keep it under 50 words and lead with CSV export.": {
    label: "Trimming the draft",
    text: "Shorter, export first: v2.4 exports any table to CSV, saves the filters you use most and searches large workspaces faster. Admins can require two-factor sign-in, and scheduled reports follow your timezone.",
  },
  "Then give me a one-line version for the changelog email.": {
    label: "Writing one line",
    text: "One line: v2.4 brings CSV export everywhere, saved filters, faster search and team-wide two-factor sign-in.",
  },
};

const SCRIPT = [
  { at: 1400, text: "Keep it under 50 words and lead with CSV export." },
  { at: 4200, text: "Then give me a one-line version for the changelog email." },
];

const replyTo = (text: string) =>
  REPLIES[text] ?? { label: "Reading your note", text: `Noted: \u201c${text}\u201d. I will work that in.` };

const at = (minutes: number) => new Date(2026, 11, 22, 9, 30 + minutes);

let counter = 0;
const nextId = (prefix: string) => `${prefix}-${++counter}`;

function start(): Turn[] {
  return [
    { id: "ask", from: "user", text: ASK, answered: true },
    { id: "reply-ask", from: "assistant", ...replyTo(ASK) },
  ];
}

export function MessageQueuePreview() {
  const [run, setRun] = useState(0);
  const [turns, setTurns] = useState<Turn[]>(start);
  const [queue, setQueue] = useState<QueuedMessage[]>([]);
  const [paused, setPaused] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const script = useRef<ReturnType<typeof setTimeout>[]>([]);
  const touched = useRef(false);

  const working = turns.some((turn) => turn.from === "assistant" && !turn.done);

  const post = useCallback((text: string) => {
    setTurns((list) => [...list, { id: nextId("you"), from: "user", text }]);
  }, []);

  const submit = useCallback(
    (text: string) => {
      setPrompt("");
      // While the agent works, a new message waits its turn.
      if (working || queue.length > 0) setQueue((list) => [...list, { id: nextId("q"), text }]);
      else post(text);
    },
    [working, queue.length, post],
  );

  // The person "types" two follow-ups into the prompt while the first reply is under way.
  const play = useCallback(() => {
    for (const id of script.current) clearTimeout(id);
    touched.current = false;
    script.current = SCRIPT.flatMap(({ at: startAt, text }) => {
      const words = text.split(" ");
      return [
        ...words.map((_, index) =>
          setTimeout(() => {
            if (!touched.current) setPrompt(words.slice(0, index + 1).join(" "));
          }, startAt + index * 70),
        ),
        setTimeout(
          () => {
            if (!touched.current) setPrompt("");
            setQueue((list) => [...list, { id: nextId("q"), text }]);
          },
          startAt + words.length * 70 + 260,
        ),
      ];
    });
  }, []);

  useEffect(() => {
    play();
    const pending = script;
    return () => {
      for (const id of pending.current) clearTimeout(id);
    };
  }, [play]);

  // The agent takes one message at a time: first anything already in the chat,
  // then, unless the queue is paused, the next queued message.
  useEffect(() => {
    if (working) return;
    const waiting = turns.find((turn) => turn.from === "user" && !turn.answered);
    if (waiting) {
      const id = setTimeout(() => {
        setTurns((list) => [
          ...list.map((turn) => (turn.id === waiting.id ? { ...turn, answered: true } : turn)),
          { id: nextId("reply"), from: "assistant", ...replyTo(waiting.text) },
        ]);
      }, 380);
      return () => clearTimeout(id);
    }
    const next = queue[0];
    // A message the person is rewriting waits for them.
    if (!next || paused || next.id === editing) return;
    const id = setTimeout(() => {
      setQueue((list) => list.filter((item) => item.id !== next.id));
      post(next.text);
    }, 900);
    return () => clearTimeout(id);
  }, [working, turns, queue, paused, editing, post]);

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <Conversation key={run} className="h-80" viewportClassName="px-4 pt-4 sm:px-5">
          {turns.map((turn, index) =>
            turn.from === "user" ? (
              <ChatMessage key={turn.id} from="user" author="Mira" time={at(index)}>
                {turn.text}
              </ChatMessage>
            ) : (
              <ChatMessage key={turn.id} author="Relay" time={at(index)} status={turn.done ? "sent" : "streaming"}>
                <Reply
                  label={turn.label ?? ""}
                  text={turn.text}
                  onDone={() => setTurns((list) => list.map((item) => (item.id === turn.id ? { ...item, done: true } : item)))}
                />
              </ChatMessage>
            ),
          )}
        </Conversation>
        <div className="flex flex-col gap-2 border-t border-border bg-surface-1/60 p-3">
          <MessageQueue
            items={queue}
            onItemsChange={(items) => setQueue(items)}
            onSendNow={(item) => {
              setQueue((list) => list.filter((entry) => entry.id !== item.id));
              post(item.text);
            }}
            paused={paused}
            onPausedChange={setPaused}
            onEditingChange={setEditing}
          />
          <AiPromptInput
            value={prompt}
            onValueChange={(value) => {
              touched.current = true;
              setPrompt(value);
            }}
            onSubmit={submit}
            labels={{ placeholder: working ? "Add a follow-up, it waits its turn" : "Message Relay" }}
          />
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="self-center"
        onClick={() => {
          setRun((value) => value + 1);
          setTurns(start());
          setQueue([]);
          setPaused(false);
          setPrompt("");
          play();
        }}
      >
        <RotateCcw aria-hidden="true" className="size-3.5" />
        Replay
      </Button>
    </div>
  );
}

function Reply({ label, text, onDone }: { label: string; text: string; onDone: () => void }) {
  const [thinking, setThinking] = useState(true);
  const [startedAt] = useState(() => Date.now());
  const finish = useRef(onDone);
  finish.current = onDone;
  // The agent works for the same time with reduced motion, when the words show at once.
  const pending = useRef(2);
  const settle = useCallback(() => {
    pending.current -= 1;
    if (pending.current === 0) finish.current();
  }, []);

  useEffect(() => {
    const think = setTimeout(() => setThinking(false), 1600);
    const work = setTimeout(settle, 1600 + text.split(" ").length * 130);
    return () => {
      clearTimeout(think);
      clearTimeout(work);
    };
  }, [text, settle]);

  return (
    <ThinkingIndicator label={label} startedAt={startedAt} showElapsedAfter={4000} done={!thinking}>
      <StreamingText text={text} markdown={false} intervalMs={130} onComplete={settle} />
    </ThinkingIndicator>
  );
}
