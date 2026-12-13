"use client";

import { Compass, Inbox, Layers, Search, Settings, Terminal } from "lucide-react";
import { useState } from "react";
import { FloatingDock, type FloatingDockItem } from "@/components/ui/floating-dock";

const DOCK_ITEMS: FloatingDockItem[] = [
  { id: "explore", label: "Explore", icon: <Compass className="size-4.5" />, shortcut: "G E" },
  { id: "search", label: "Search", icon: <Search className="size-4.5" />, shortcut: "⌘K" },
  { id: "inbox", label: "Inbox", icon: <Inbox className="size-4.5" />, shortcut: "G I" },
  { id: "layers", label: "Layers", icon: <Layers className="size-4.5" />, shortcut: "G L" },
  { id: "terminal", label: "Console", icon: <Terminal className="size-4.5" />, shortcut: "⌘J" },
  { id: "settings", label: "Settings", icon: <Settings className="size-4.5" />, shortcut: "⌘," },
];

export function FloatingDockPreview() {
  const [activeId, setActiveId] = useState<string>("explore");
  const activeItem = DOCK_ITEMS.find((item) => item.id === activeId);

  return (
    <div className="flex w-full flex-col items-center gap-4 pt-10 pb-2">
      <FloatingDock
        sound
        aria-label="Workspace dock"
        items={DOCK_ITEMS}
        activeId={activeId}
        onActiveChange={setActiveId}
      />

      <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground">
        <span>Active workspace:</span>
        <span className="font-medium text-foreground">{activeItem?.label ?? activeId}</span>
      </div>
    </div>
  );
}
