"use client";

import { FileText, User } from "lucide-react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  TokenInputTokenRemove,
  type TokenInputValue,
} from "@/components/ui/token-input";
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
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

const FILES = [
  { value: "src/routes.ts", label: "routes.ts" },
  { value: "src/styles.css", label: "styles.css" },
  { value: "package.json", label: "package.json" },
];

const INITIAL_DRAFT: TokenInputValue = [
  "Review ",
  { type: "file", value: "src/routes.ts", label: "routes.ts" },
  " with ",
  { type: "mention", value: "hollis", label: "Hollis Grant" },
  " ",
];

export function TokenInputPreview() {
  return (
    <div className="w-full max-w-md">
      <Field name="prompt">
        <FieldLabel>Prompt</FieldLabel>
        <TokenInput
          defaultValue={INITIAL_DRAFT}
          sound
          renderToken={(token) => (
            <TokenInputToken>
              {token.type === "file" ? (
                <FileText className="size-3 text-sky" aria-hidden="true" />
              ) : (
                <User className="size-3 text-fader-accent" aria-hidden="true" />
              )}
              <span>{token.label}</span>
              <TokenInputTokenRemove />
            </TokenInputToken>
          )}
        >
          <TokenInputEditor placeholder="Type @ to mention someone or # for a file..." />
          <TriggerMenu
            sound
            triggers={[
              { char: "@", type: "mention", items: PEOPLE },
              { char: "#", type: "file", items: FILES },
            ]}
          >
            <TriggerMenuStatus visuallyHidden />
            <TriggerMenuContent>
              <TriggerMenuEmpty>No matches</TriggerMenuEmpty>
              <TriggerMenuList>
                {(state) =>
                  (state.items as TriggerMenuDataItem[]).map((item) => (
                    <TriggerMenuItem
                      key={item.value}
                      value={item.value}
                      label={item.label}
                    >
                      {item.label}
                    </TriggerMenuItem>
                  ))
                }
              </TriggerMenuList>
            </TriggerMenuContent>
          </TriggerMenu>
        </TokenInput>
        <FieldDescription>
          Type @ for people or # for files. Press Backspace to delete a chip.
        </FieldDescription>
      </Field>
    </div>
  );
}
