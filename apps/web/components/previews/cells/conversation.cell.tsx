"use client";

import { useEffect, useRef } from "react";
import { ChatMessage } from "@/components/ui/chat-message";
import { Conversation } from "@/components/ui/conversation";

export function ConversationCell() {
  const box = useRef<HTMLDivElement>(null);
  // It opens at the end. Back at the start, the way down shows.
  useEffect(() => {
    const timer = setTimeout(() => box.current?.querySelector(".cell-scroll")?.scrollTo(0, 0), 60);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div ref={box} className="w-full">
      <Conversation className="h-48" viewportClassName="cell-scroll px-0 pt-0">
        <ChatMessage from="user">Can you list all 14 orders?</ChatMessage>
        <ChatMessage className="mt-32">Here they are, newest first.</ChatMessage>
      </Conversation>
    </div>
  );
}
