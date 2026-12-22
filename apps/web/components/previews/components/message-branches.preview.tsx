"use client";

import { useEffect, useRef, useState } from "react";
import { ChatMessage } from "@/components/ui/chat-message";
import { MessageActions } from "@/components/ui/message-actions";
import { MessageBranches } from "@/components/ui/message-branches";
import { StreamingText } from "@/components/ui/streaming-text";

const at = (minutes: number) => new Date(2026, 11, 22, 11, 20 + minutes);

const DRAFTS = [
  "Subject: Fader UI 2.0 is here. Forty new components, every one of them operable by your agent.",
  "Subject: Your agent can now press the buttons. Meet Fader UI 2.0.",
  "Subject: 40 new components, one new idea: UI your agent can use. Fader UI 2.0 ships today.",
  "Subject: Fader UI 2.0: components that people and agents use the same way.",
];

export function MessageBranchesPreview() {
  const [versions, setVersions] = useState(() => DRAFTS.slice(0, 2).map((text, index) => ({ id: `draft-${index + 1}`, text })));
  const [current, setCurrent] = useState(2);
  const [streaming, setStreaming] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const regenerate = () =>
    new Promise<void>((resolve) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const next = [...versions, { id: `draft-${versions.length + 1}`, text: DRAFTS[versions.length % DRAFTS.length] ?? "" }];
        setVersions(next);
        // The person asked for this one, so the app takes them to it.
        setCurrent(next.length);
        setStreaming(next.length);
        resolve();
      }, 500);
    });

  const shown = versions[current - 1]?.text ?? "";

  return (
    <div className="flex w-full max-w-lg flex-col rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
      <ChatMessage from="user" author="Priya" time={at(0)}>
        Write a subject line for the 2.0 launch email. Short, no hype words.
      </ChatMessage>
      <ChatMessage author="Quill" time={at(1)} status={streaming ? "streaming" : "sent"}>
        <MessageBranches
          value={current}
          onValueChange={(version) => {
            setCurrent(version);
            // Leaving a reply that is still arriving shows it whole on the way back.
            if (version !== streaming) setStreaming(null);
          }}
          aria-label="Subject line drafts"
          actions={
            <MessageActions
              copyText={shown}
              onRegenerate={versions.length < 6 ? regenerate : undefined}
              disabled={streaming !== null}
            />
          }
        >
          {versions.map((version, index) =>
            index + 1 === streaming ? (
              <StreamingText key={version.id} text={version.text} markdown={false} onComplete={() => setStreaming(null)} />
            ) : (
              <p key={version.id}>{version.text}</p>
            ),
          )}
        </MessageBranches>
      </ChatMessage>
    </div>
  );
}
