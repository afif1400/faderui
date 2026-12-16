"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { useHighlightedCode } from "@/lib/hooks/use-highlighted-code";

const PANEL = `import { createAgent } from "@ui-sdk/react/agent";
import { Switch } from "@/components/ui/switch";

const agent = createAgent();

export function QuietHours() {
  return <Switch aria-label="Quiet hours" />;
}

export async function turnOn() {
  const [control] = agent.snapshot();
  const result = await agent.act({
    steps: [
      { ref: control.ref, action: "setChecked", args: [true] },
    ],
  });
  if (!result.ok) throw new Error(result.error?.message);
  return agent.snapshot();
}
`;

const STYLES = `.quiet-hours {
  display: flex;
  gap: 0.75rem;
  border-radius: 1rem;
}
`;

/** The marked lines of each step of the walk-through. */
const STEPS = [[4], [7], [10, 11, 12]];

export function CodeBlockPreview() {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState("quiet-hours.tsx");
  const files = useHighlightedCode([
    { name: "quiet-hours.tsx", language: "tsx", code: PANEL, highlightLines: STEPS[step] },
    { name: "quiet-hours.css", language: "css", code: STYLES },
  ]);

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-4">
      <CodeBlock
        lineNumbers
        sound
        value={file}
        onValueChange={setFile}
        files={files}
      />
      <Button
        size="sm"
        variant="outline"
        disabled={file !== "quiet-hours.tsx"}
        onClick={() => setStep((current) => (current + 1) % STEPS.length)}
      >
        Next step
        <ArrowRight aria-hidden="true" className="size-3.5" />
      </Button>
    </div>
  );
}
