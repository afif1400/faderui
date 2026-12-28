"use client";

import { Search } from "lucide-react";
import { Pill, Popup, Row, Still } from "./still";

export function AutocompleteCell() {
  return (
    <Still className="w-full max-w-60 gap-1.5">
      <Pill className="border-ring ring-2 ring-ring/20">
        <Search className="size-4 text-muted-foreground" />
        <span className="flex items-center">
          motion
          <span className="ml-px h-4 w-px bg-foreground" />
        </span>
      </Pill>
      <Popup>
        {["motion guide", "motion tokens", "motion off"].map((topic, index) => (
          <Row key={topic} on={index === 0}>
            <Search className="size-3.5 text-ink-3" />
            {topic}
          </Row>
        ))}
      </Popup>
    </Still>
  );
}
