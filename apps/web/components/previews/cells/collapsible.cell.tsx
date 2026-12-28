"use client";

import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";

export function CollapsibleCell() {
  return (
    <Collapsible defaultOpen sound>
      <CollapsibleTrigger>What changed</CollapsibleTrigger>
      <CollapsiblePanel>
        <ul className="flex list-disc flex-col gap-1.5 pl-4">
          <li>Panels open at the speed you set</li>
          <li>Fields keep what you typed</li>
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  );
}
