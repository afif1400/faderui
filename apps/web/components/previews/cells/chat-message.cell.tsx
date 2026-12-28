"use client";

import { ChatMessage } from "@/components/ui/chat-message";

export function ChatMessageCell() {
  return (
    <div className="flex w-full flex-col">
      <ChatMessage from="user">Can we pay once a year?</ChatMessage>
      <ChatMessage>Yes. I moved you to yearly billing, and you keep all 12 seats.</ChatMessage>
    </div>
  );
}
