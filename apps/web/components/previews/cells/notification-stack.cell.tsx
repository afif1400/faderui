"use client";

import { useState } from "react";
import { NotificationStack, type NotificationStackItem } from "@/components/ui/notification-stack";

const NEWS: NotificationStackItem[] = [
  { id: "1", title: "The build is ready", description: "All 12 regions passed.", timestamp: "1m ago", tone: "highlight" },
  { id: "2", title: "Maya left a comment", description: "On the pricing page.", timestamp: "8m ago" },
  { id: "3", title: "Backup finished", description: "2.1 GB saved.", timestamp: "1h ago" },
];

export function NotificationStackCell() {
  const [items, setItems] = useState(NEWS);
  const [expanded, setExpanded] = useState(false);
  return (
    <NotificationStack
      sound
      aria-label="Notifications"
      labels={{ heading: "Inbox" }}
      notifications={items}
      expanded={expanded}
      onExpandedChange={setExpanded}
      onDismiss={(id) => setItems((all) => all.filter((item) => item.id !== id))}
      onClearAll={() => setItems([])}
    />
  );
}
