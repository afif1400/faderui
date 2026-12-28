"use client";

import { useState } from "react";
import { ThinkingIndicator } from "@/components/ui/thinking-indicator";

export function ThinkingIndicatorCell() {
  const [startedAt] = useState(() => Date.now() - 4000);
  return (
    <div className="flex justify-center">
      <ThinkingIndicator label="Reading 3 invoices" startedAt={startedAt} />
    </div>
  );
}
