"use client";

import { useEffect, useRef, useState } from "react";
import { ChatMessage, type ChatMessageStatus } from "@/components/ui/chat-message";

const at = (minutes: number) => new Date(Date.UTC(2026, 11, 22, 9, 30 + minutes));

export function ChatMessagePreview() {
  const [invoice, setInvoice] = useState<ChatMessageStatus>("failed");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const retry = () => {
    setInvoice("sending");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setInvoice("sent"), 1200);
  };

  return (
    <div className="flex w-full max-w-lg flex-col rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
      <ChatMessage from="system" time={at(0)}>
        Atlas can read your billing workspace
      </ChatMessage>
      <ChatMessage from="user" author="Maya" time={at(1)}>
        Can you move us to annual billing before the 31st?
      </ChatMessage>
      <ChatMessage from="user" author="Maya" time={at(1)}>
        Keep all 12 seats.
      </ChatMessage>
      <ChatMessage author="Atlas" time={at(2)}>
        <p>
          Done. Your plan switches to annual on December 30 with all 12 seats. The prorated charge is $184.20, billed to
          the card ending 4242.
        </p>
      </ChatMessage>
      <ChatMessage from="user" author="Maya" time={at(4)} status={invoice} onRetry={retry}>
        Please email the invoice to finance@northwind.io
      </ChatMessage>
    </div>
  );
}
