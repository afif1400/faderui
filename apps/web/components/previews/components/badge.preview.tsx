"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const FILTERS = ["Design", "Agents", "Motion", "Sound"];

const STAGES: { label: string; tone: BadgeTone }[] = [
  { label: "Queued", tone: "neutral" },
  { label: "Building", tone: "info" },
  { label: "Live", tone: "success" },
];

export function BadgePreview() {
  const [unread, setUnread] = useState(8);
  const [stage, setStage] = useState(1);
  const [filters, setFilters] = useState(FILTERS);

  return (
    <div className="flex flex-col items-center gap-7">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Badge tone="success" dot>
          Operational
        </Badge>
        <Badge tone="info">Beta</Badge>
        <Badge tone="warning" variant="outline">
          Expires soon
        </Badge>
        <Badge tone="destructive" variant="solid">
          Failed
        </Badge>
        <Badge variant="solid">New</Badge>
      </div>

      <div className="flex items-center gap-3">
        <Button size="icon" variant="outline" aria-label="One less" onClick={() => setUnread((n) => Math.max(0, n - 1))}>
          <Minus aria-hidden="true" className="size-4" />
        </Button>
        <Badge tone="info" count={unread}>
          Unread
        </Badge>
        <Button size="icon" variant="outline" aria-label="More" onClick={() => setUnread((n) => n + 23)}>
          <Plus aria-hidden="true" className="size-4" />
        </Button>
      </div>

      <button
        type="button"
        onClick={() => setStage((current) => (current + 1) % STAGES.length)}
        className="cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Badge dot tone={STAGES[stage]?.tone}>
          {STAGES[stage]?.label}
        </Badge>
      </button>

      <div className="flex h-8 items-center gap-2">
        {filters.map((filter) => (
          <Badge
            key={filter}
            variant="outline"
            removable
            sound
            onRemoved={() => setFilters((current) => current.filter((entry) => entry !== filter))}
          >
            {filter}
          </Badge>
        ))}
        {filters.length === 0 ? (
          <Button size="sm" variant="ghost" onClick={() => setFilters(FILTERS)}>
            Reset filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
