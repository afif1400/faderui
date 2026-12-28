"use client";

import { ChartLine, FileText, GitCompare } from "lucide-react";
import { PromptSuggestions } from "@/components/ui/prompt-suggestions";

export function PromptSuggestionsCell() {
  return (
    <PromptSuggestions
      suggestions={[
        { id: "a", label: "Why did sales dip in March?", icon: <ChartLine /> },
        { id: "b", label: "Draft the release notes", icon: <FileText /> },
        { id: "c", label: "Compare two plans", icon: <GitCompare /> },
      ]}
      onSelect={() => undefined}
    />
  );
}
