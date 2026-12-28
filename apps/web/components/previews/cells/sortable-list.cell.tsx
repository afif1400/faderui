"use client";

import { useState } from "react";
import { SortableList, type SortableListItemData } from "@/components/ui/sortable-list";

export function SortableListCell() {
  const [items, setItems] = useState<SortableListItemData[]>([
    { id: "a", label: "Design" },
    { id: "b", label: "Build" },
    { id: "c", label: "Ship" },
  ]);
  return <SortableList sound aria-label="Steps" items={items} onReorder={setItems} />;
}
