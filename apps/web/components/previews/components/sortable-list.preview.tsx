"use client";

import { useState } from "react";
import { SortableList, type SortableListItemData } from "@/components/ui/sortable-list";

const INITIAL_STAGES: SortableListItemData[] = [
  {
    id: "lint",
    label: "Typecheck & lint",
    description: "Strict TypeScript and Biome rules",
    meta: "1.2s",
  },
  {
    id: "a11y",
    label: "A11y & agent suite",
    description: "Run jest-axe and createAgent() checks",
    meta: "3.4s",
  },
  {
    id: "browser",
    label: "Motion harness",
    description: "Measure popup entrance and exit frames",
    meta: "6.8s",
  },
  {
    id: "prerender",
    label: "Static prerender",
    description: "Emit registry JSON and OG images",
    meta: "9.1s",
  },
];

export function SortableListPreview() {
  const [stages, setStages] = useState<SortableListItemData[]>(INITIAL_STAGES);

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <SortableList
        sound
        aria-label="Release pipeline order"
        items={stages}
        onReorder={setStages}
      />
    </div>
  );
}
