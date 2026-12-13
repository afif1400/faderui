"use client";

import { Plus, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  NotificationStack,
  type NotificationStackItem,
} from "@/components/ui/notification-stack";
import { useSound } from "@/lib/sound";
import { notifySound } from "@/lib/sounds/notify";

const INITIAL_NOTIFICATIONS: NotificationStackItem[] = [
  {
    id: "n-deploy",
    title: "Deploy ready",
    description: "edge-router v2.14.0 passed health checks across 12 regions.",
    timestamp: "1m ago",
    tone: "highlight",
  },
  {
    id: "n-harness",
    title: "Harness passed",
    description: "All 15 popup cases met strict exit and reopen budgets in Chromium.",
    timestamp: "8m ago",
    tone: "default",
  },
  {
    id: "n-registry",
    title: "Registry synced",
    description: "108 installable items validated with zero missing JSDoc fields.",
    timestamp: "22m ago",
    tone: "default",
  },
  {
    id: "n-review",
    title: "Audit clean",
    description: "jest-axe reported zero violations across Wave 2 components.",
    timestamp: "1h ago",
    tone: "muted",
  },
];

const EXTRA_EVENTS: Omit<NotificationStackItem, "id">[] = [
  {
    title: "Cache purged at edge",
    description: "Invalidated /r/*.json registry manifest in 140 ms.",
    timestamp: "just now",
    tone: "highlight",
  },
  {
    title: "Agent snapshot verified",
    description: "createAgent() detected all interactive actions on /components.",
    timestamp: "just now",
    tone: "default",
  },
];

export function NotificationStackPreview() {
  const [items, setItems] = useState<NotificationStackItem[]>(INITIAL_NOTIFICATIONS);
  const [expanded, setExpanded] = useState(false);
  const counterRef = useRef(0);
  const playNotify = useSound(notifySound, { enabled: true });

  const pushNotification = () => {
    const template = EXTRA_EVENTS[counterRef.current % EXTRA_EVENTS.length];
    counterRef.current += 1;
    if (!template) return;
    setItems((prev) => [{ id: `n-live-${counterRef.current}`, ...template }, ...prev]);
    playNotify();
  };

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-3">
      <NotificationStack
        sound
        aria-label="System notifications"
        notifications={items}
        expanded={expanded}
        onExpandedChange={setExpanded}
        onDismiss={(id) => setItems((prev) => prev.filter((item) => item.id !== id))}
        onClearAll={() => setItems([])}
      />

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="sm" variant="outline" onClick={pushNotification}>
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Push notification</span>
        </Button>
        {items.length === 0 ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setItems(INITIAL_NOTIFICATIONS)}
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Restore sample</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
