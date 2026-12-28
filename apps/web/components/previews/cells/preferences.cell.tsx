"use client";

import { createPreference, Preferences, usePreference } from "@/components/ui/preferences";
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@/components/ui/segmented-control";

const spacing = createPreference({
  values: ["roomy", "tight"],
  defaultValue: "roomy",
  attribute: "data-cell-spacing",
});

export function PreferencesCell() {
  const { value } = usePreference(spacing);
  return (
    <Preferences preferences={[spacing]}>
      <div className="flex w-full max-w-60 flex-col items-center gap-4">
        <SegmentedControl aria-label="Spacing" size="sm" value={value} onValueChange={(next) => next && spacing.set(next as "roomy" | "tight")}>
          <SegmentedControlIndicator />
          <SegmentedControlItem value="roomy">Roomy</SegmentedControlItem>
          <SegmentedControlItem value="tight">Tight</SegmentedControlItem>
        </SegmentedControl>
        <ul className="w-full divide-y divide-border rounded-xl border border-border bg-card text-sm">
          {["Inbox", "Drafts", "Sent"].map((name) => (
            <li key={name} className="px-3.5 py-2 in-[[data-cell-spacing=tight]]:py-0.5">
              {name}
            </li>
          ))}
        </ul>
      </div>
    </Preferences>
  );
}
