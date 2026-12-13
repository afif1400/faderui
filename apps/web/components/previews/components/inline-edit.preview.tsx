"use client";

import { useState } from "react";
import { InlineEdit } from "@/components/ui/inline-edit";

export function InlineEditPreview() {
  const [title, setTitle] = useState("Release v1.1 — Wave 2");
  const [branch, setBranch] = useState("feat/v1-1-wave-2-components");

  return (
    <div className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-1">
        <span className="px-2.5 font-mono text-xs text-muted-foreground">Project heading</span>
        <InlineEdit
          sound
          size="lg"
          aria-label="Project heading"
          value={title}
          onValueChange={setTitle}
        />
      </div>

      <div className="h-px bg-border" />

      <div className="flex flex-col gap-1">
        <span className="px-2.5 font-mono text-xs text-muted-foreground">Target branch</span>
        <InlineEdit
          sound
          size="md"
          aria-label="Target branch"
          value={branch}
          onValueChange={setBranch}
        />
      </div>

      <p className="px-2.5 text-xs text-muted-foreground">
        Click any value to edit. Press Enter to save or Escape to revert.
      </p>
    </div>
  );
}
