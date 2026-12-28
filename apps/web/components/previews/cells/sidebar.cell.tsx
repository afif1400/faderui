"use client";

import { Activity, Inbox, SquareCheck } from "lucide-react";
import { useState } from "react";
import { Sidebar } from "@/components/ui/sidebar";

export function SidebarCell() {
  const [value, setValue] = useState<string | null>("inbox");
  return (
    <div className="h-46 w-full overflow-hidden rounded-2xl border border-border bg-background">
      <Sidebar
        label="Northwind"
        drawerBelow={0}
        shortcut={false}
        value={value}
        onValueChange={setValue}
        header={<span className="flex h-10 items-center px-2.5 text-sm font-semibold">Northwind</span>}
        sections={[
          {
            id: "you",
            items: [
              { id: "inbox", label: "Inbox", icon: <Inbox />, count: 12 },
              { id: "issues", label: "My issues", icon: <SquareCheck />, count: 3 },
              { id: "activity", label: "Activity", icon: <Activity /> },
            ],
          },
        ]}
      />
    </div>
  );
}
