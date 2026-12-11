"use client";

import {
  Autocomplete,
  AutocompleteClear,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemText,
  AutocompleteLabel,
  AutocompleteList,
  AutocompleteTrigger,
} from "@/components/ui/autocomplete";

const COMMANDS = [
  "Motion spring tokens",
  "Popup layer bridge",
  "Reduced motion fade",
  "Synthesized tick sound",
  "Keyboard typeahead",
  "Agent snapshot bridge",
  "Accessible combobox",
];

export function AutocompletePreview() {
  return (
    <div className="w-full max-w-xs">
      <Autocomplete openOnFocus sound>
        <AutocompleteLabel>Search docs</AutocompleteLabel>
        <div className="relative flex items-center gap-1.5">
          <div className="relative flex-1">
            <AutocompleteInput placeholder="Type or pick a topic..." className="pr-8" />
            <AutocompleteClear className="absolute top-1/2 right-1.5 -translate-y-1/2" />
          </div>
          <AutocompleteTrigger />
        </div>
        <AutocompleteContent>
          <AutocompleteEmpty>No matching topics.</AutocompleteEmpty>
          <AutocompleteList>
            {COMMANDS.map((topic) => (
              <AutocompleteItem key={topic} value={topic}>
                <AutocompleteItemText />
              </AutocompleteItem>
            ))}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
    </div>
  );
}
