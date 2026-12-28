"use client";

import { Compass, Inbox, Layers, Search, Settings } from "lucide-react";
import { useState } from "react";
import { FloatingDock } from "@/components/ui/floating-dock";

export function FloatingDockCell() {
  const [active, setActive] = useState("explore");
  return (
    <FloatingDock
      sound
      aria-label="Dock"
      activeId={active}
      onActiveChange={setActive}
      items={[
        { id: "explore", label: "Explore", icon: <Compass className="size-4.5" /> },
        { id: "search", label: "Search", icon: <Search className="size-4.5" /> },
        { id: "inbox", label: "Inbox", icon: <Inbox className="size-4.5" /> },
        { id: "layers", label: "Layers", icon: <Layers className="size-4.5" /> },
        { id: "settings", label: "Settings", icon: <Settings className="size-4.5" /> },
      ]}
    />
  );
}
