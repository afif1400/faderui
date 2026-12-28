"use client";

import { User } from "lucide-react";
import {
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  TokenInputTokenRemove,
  type TokenInputValue,
} from "@/components/ui/token-input";

const DRAFT: TokenInputValue = ["Ask ", { type: "mention", value: "maya", label: "Maya Lin" }, " to look"];

export function TokenInputCell() {
  return (
    <TokenInput
      defaultValue={DRAFT}
      renderToken={(token) => (
        <TokenInputToken>
          <User className="size-3 text-fader-accent" aria-hidden="true" />
          <span>{token.label}</span>
          <TokenInputTokenRemove />
        </TokenInputToken>
      )}
    >
      <TokenInputEditor aria-label="Message" />
    </TokenInput>
  );
}
