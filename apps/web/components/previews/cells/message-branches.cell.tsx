"use client";

import { MessageBranches } from "@/components/ui/message-branches";

export function MessageBranchesCell() {
  return (
    <MessageBranches defaultValue={3} aria-label="Subject lines">
      <p className="text-[15px] leading-relaxed">Meet the new calendar.</p>
      <p className="text-[15px] leading-relaxed">Your week, on one page.</p>
      <p className="text-[15px] leading-relaxed">Swap a shift in two taps.</p>
    </MessageBranches>
  );
}
