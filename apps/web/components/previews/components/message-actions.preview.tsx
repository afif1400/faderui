"use client";

import { Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChatMessage } from "@/components/ui/chat-message";
import { MessageActions, type MessageFeedback } from "@/components/ui/message-actions";
import { StreamingText } from "@/components/ui/streaming-text";

const REPLIES = [
  "Retries back off from 200 ms and double each time, capped at 5 s. After the fifth failure the job moves to the dead-letter queue so it stops blocking the worker.",
  "Each retry waits twice as long as the last: 200 ms, 400 ms, 800 ms, then 1.6 s and 3.2 s. A sixth failure parks the job in the dead-letter queue, where you can replay it by hand.",
];

export function MessageActionsPreview() {
  const [reply, setReply] = useState(0);
  const [streaming, setStreaming] = useState(false);
  const [feedback, setFeedback] = useState<MessageFeedback>(null);
  const [question, setQuestion] = useState("How do the payment webhook retries back off?");
  const [editing, setEditing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const regenerate = () =>
    new Promise<void>((resolve) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setReply((current) => (current + 1) % REPLIES.length);
        setFeedback(null);
        setStreaming(true);
        resolve();
      }, 700);
    });

  return (
    <div className="flex w-full max-w-lg flex-col rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
      <ChatMessage
        from="user"
        author="Sam"
        text={question}
        actions={<MessageActions copyText={question} onEdit={() => setEditing(true)} />}
      >
        {editing ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get("question");
              if (typeof value === "string" && value.trim()) setQuestion(value.trim());
              setEditing(false);
            }}
          >
            <textarea
              name="question"
              aria-label="Edit message"
              defaultValue={question}
              rows={2}
              // biome-ignore lint/a11y/noAutofocus: editing starts where the person asked for it
              autoFocus
              className="w-64 max-w-full resize-none rounded-2xl border border-border bg-background px-3 py-2 text-sm pointer-coarse:text-base outline-none focus-visible:border-ring"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="h-7 cursor-pointer rounded-full px-3 text-xs text-muted-foreground hover:bg-surface-3 hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-7 cursor-pointer rounded-full bg-primary px-3 text-xs font-medium text-primary-foreground"
              >
                Save
              </button>
            </div>
          </form>
        ) : (
          question
        )}
      </ChatMessage>
      <ChatMessage
        author="Relay"
        status={streaming ? "streaming" : "sent"}
        text={REPLIES[reply]}
        actions={
          <MessageActions
            sound
            copyText={REPLIES[reply]}
            feedback={feedback}
            onFeedbackChange={setFeedback}
            onRegenerate={regenerate}
            actions={[
              {
                id: "read-aloud",
                label: speaking ? "Stop reading" : "Read aloud",
                icon: <Volume2 />,
                onSelect: () => setSpeaking((current) => !current),
              },
            ]}
          />
        }
      >
        <StreamingText
          key={reply}
          text={REPLIES[reply] ?? ""}
          instant={reply === 0 && !streaming}
          onComplete={() => setStreaming(false)}
        />
      </ChatMessage>
    </div>
  );
}
