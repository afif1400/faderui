"use client";

import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field";
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
  type TriggerMenuDataItem,
} from "@/components/ui/trigger-menu";

const PEOPLE = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Ines Moreau" },
  { value: "kofi", label: "Kofi Mensah" },
  { value: "wren", label: "Wren Takahashi" },
];

const COMMANDS = [
  { value: "assign", label: "assign" },
  { value: "remind", label: "remind" },
  { value: "status", label: "status" },
];

export function TriggerMenuPreview() {
  return (
    <div className="w-full max-w-md">
      <TriggerMenu
        sound
        triggers={[
          { char: "@", type: "mention", items: PEOPLE },
          { char: "/", type: "command", items: COMMANDS },
        ]}
      >
        <Field name="comment">
          <FieldLabel>Comment</FieldLabel>
          {/* A textarea grows past one line, so it keeps the 16 px field curve instead of the pill. */}
          <FieldControl
            className="h-auto rounded-2xl"
            render={
              <TriggerMenuInput placeholder="Type @ to mention someone or / for a command..." />
            }
          />
          <FieldDescription>
            Use Arrow keys and Enter to insert a suggestion at the caret.
          </FieldDescription>
        </Field>
        <TriggerMenuStatus visuallyHidden />
        <TriggerMenuContent>
          <TriggerMenuEmpty>No matching suggestions</TriggerMenuEmpty>
          <TriggerMenuList>
            {(state) =>
              (state.items as TriggerMenuDataItem[]).map((item) => (
                <TriggerMenuItem
                  key={item.value}
                  value={item.value}
                  label={item.label}
                >
                  <span>{item.label}</span>
                  <span className="ms-auto font-mono text-xs text-muted-foreground">
                    {item.value}
                  </span>
                </TriggerMenuItem>
              ))
            }
          </TriggerMenuList>
        </TriggerMenuContent>
      </TriggerMenu>
    </div>
  );
}
