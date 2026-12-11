"use client";

import { Button } from "@/components/ui/button";
import { createPreference, Preferences, usePreference } from "@/components/ui/preferences";

const densityPreference = createPreference({
  values: ["comfortable", "compact"],
  defaultValue: "comfortable",
  attribute: "data-density",
});

const ITEMS = [
  { name: "Button", category: "Component" },
  { name: "Dialog", category: "Component" },
  { name: "Select", category: "Component" },
  { name: "Copy Button", category: "Micro-interaction" },
];

export function PreferencesPreview() {
  const { value } = usePreference(densityPreference);

  return (
    <Preferences preferences={[densityPreference]}>
      <div className="group/pref w-full max-w-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">Density</span>
          <fieldset className="flex gap-1.5 border-0 p-0">
            <legend className="sr-only">List density</legend>
            <Button
              size="sm"
              variant={value === "comfortable" ? "primary" : "outline"}
              aria-pressed={value === "comfortable"}
              onClick={() => densityPreference.set("comfortable")}
            >
              Comfortable
            </Button>
            <Button
              size="sm"
              variant={value === "compact" ? "primary" : "outline"}
              aria-pressed={value === "compact"}
              onClick={() => densityPreference.set("compact")}
            >
              Compact
            </Button>
          </fieldset>
        </div>
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {ITEMS.map((item) => (
            <li
              key={item.name}
              className="flex items-center justify-between px-3.5 py-2.5 text-sm in-[[data-density=compact]]:py-1.5 in-[[data-density=compact]]:text-xs"
            >
              <span className="font-medium text-foreground">{item.name}</span>
              <span className="text-muted-foreground">{item.category}</span>
            </li>
          ))}
        </ul>
      </div>
    </Preferences>
  );
}
