"use client";

import { useState } from "react";
import { MessageQueue, type QueuedMessage } from "@/components/ui/message-queue";

export function MessageQueueCell() {
  const [items, setItems] = useState<QueuedMessage[]>([
    { id: "1", text: "Then add a test for it" },
    { id: "2", text: "And update the changelog" },
  ]);
  return <MessageQueue items={items} onItemsChange={setItems} onSendNow={(item) => setItems((all) => all.filter((each) => each.id !== item.id))} />;
}
