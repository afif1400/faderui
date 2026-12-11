"use client";

import { useState } from "react";
import { ExpandableSearch } from "@/components/micro/expandable-search";

export function ExpandableSearchPreview() {
  const [query, setQuery] = useState("");

  return (
    <div className="flex flex-col items-center gap-2.5">
      <ExpandableSearch
        query={query}
        onQueryChange={setQuery}
        placeholder="Filter components..."
      />
      <p className="text-xs text-muted-foreground">
        {query ? `Filtering by "${query}"` : "Click the icon or press Escape to collapse"}
      </p>
    </div>
  );
}
