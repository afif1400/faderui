"use client";

import { Bell, Mail, MessageSquare } from "lucide-react";
import { Listbox, ListboxItem, ListboxItemIcon, ListboxItemIndicator } from "@/components/ui/listbox";

export function ListboxCell() {
  return (
    <Listbox multiple defaultValue={["mentions"]} aria-label="Alerts" sound className="w-full max-w-56">
      <ListboxItem value="mentions">
        <ListboxItemIcon>
          <MessageSquare />
        </ListboxItemIcon>
        <span>Mentions</span>
        <ListboxItemIndicator />
      </ListboxItem>
      <ListboxItem value="digest">
        <ListboxItemIcon>
          <Mail />
        </ListboxItemIcon>
        <span>Daily digest</span>
        <ListboxItemIndicator />
      </ListboxItem>
      <ListboxItem value="releases">
        <ListboxItemIcon>
          <Bell />
        </ListboxItemIcon>
        <span>Releases</span>
        <ListboxItemIndicator />
      </ListboxItem>
    </Listbox>
  );
}
