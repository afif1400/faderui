"use client";

import { useState } from "react";
import { AiPromptInput } from "@/components/ui/ai-prompt-input";

export function AiPromptInputCell() {
  const [value, setValue] = useState("");
  return (
    <AiPromptInput value={value} onValueChange={setValue} onSubmit={() => setValue("")} onAttachClick={() => undefined} labels={{ placeholder: "Ask anything" }} />
  );
}
