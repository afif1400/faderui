"use client";

import { ReactionPill } from "@/components/micro/reaction-pill";

export function ReactionPillPreview() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <ReactionPill emoji="🔥" label="Fire" count={18} defaultReacted sound />
      <ReactionPill emoji="✨" label="Sparkles" count={9} sound />
      <ReactionPill emoji="🚀" label="Ship" count={4} sound />
    </div>
  );
}
