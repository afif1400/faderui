"use client";

import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxClear,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@/components/ui/combobox";

const FRAMEWORKS = [
  { value: "react", label: "React" },
  { value: "tanstack", label: "TanStack Start" },
  { value: "next", label: "Next.js" },
  { value: "vite", label: "Vite" },
  { value: "astro", label: "Astro" },
];

const TAGS = [
  { value: "motion", label: "Motion" },
  { value: "a11y", label: "Accessibility" },
  { value: "sound", label: "Web Audio" },
  { value: "agents", label: "Agent Operable" },
  { value: "i18n", label: "Localized" },
];

const frameworkLabel = (value: string) =>
  FRAMEWORKS.find((item) => item.value === value)?.label ?? value;

const tagLabel = (value: string) =>
  TAGS.find((item) => item.value === value)?.label ?? value;

export function ComboboxPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <Combobox defaultValue="tanstack" itemToLabel={frameworkLabel} sound>
        <ComboboxLabel>Framework</ComboboxLabel>
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <ComboboxInput placeholder="Search frameworks..." className="pr-8" />
            <ComboboxClear className="absolute top-1/2 right-1.5 -translate-y-1/2" />
          </div>
          <ComboboxTrigger />
        </div>
        <ComboboxContent>
          <ComboboxEmpty>No frameworks found.</ComboboxEmpty>
          <ComboboxList>
            {FRAMEWORKS.map((framework) => (
              <ComboboxItem key={framework.value} value={framework.value} label={framework.label}>
                <ComboboxItemText />
                <ComboboxItemIndicator />
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>

      <Combobox multiple defaultValue={["motion", "a11y"]} itemToLabel={tagLabel} sound>
        <ComboboxLabel>Capabilities</ComboboxLabel>
        <div className="flex items-start gap-1.5">
          <ComboboxChips className="flex-1">
            <ComboboxValue>
              {(state) =>
                (state.value as string[]).map((val, index) => (
                  <ComboboxChip key={val} value={val}>
                    <span>{state.labels[index]}</span>
                    <ComboboxChipRemove />
                  </ComboboxChip>
                ))
              }
            </ComboboxValue>
            <ComboboxInput placeholder="Add tags..." />
          </ComboboxChips>
          <ComboboxTrigger />
        </div>
        <ComboboxContent>
          <ComboboxEmpty>No matching tags.</ComboboxEmpty>
          <ComboboxList>
            {TAGS.map((tag) => (
              <ComboboxItem key={tag.value} value={tag.value} label={tag.label}>
                <ComboboxItemText />
                <ComboboxItemIndicator />
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}
