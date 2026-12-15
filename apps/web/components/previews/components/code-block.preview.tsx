"use client";

import { ArrowRight } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";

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
  if (!result.ok) throw new Error(result.error.message);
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

const TOKEN = /("[^"]*")|\b(import|from|export|const|function|async|await|return|if|throw|new)\b|(\b\d[\w.]*\b)/g;

// A few lines of coloring, so this demo needs no highlighter. In an app, pass
// Shiki's inline HTML instead:
//   const html = await codeToHtml(code, { lang: "tsx", theme: "vitesse-light", structure: "inline" });
//   highlighted: <span dangerouslySetInnerHTML={{ __html: html }} />
function color(code: string) {
  const parts: ReactNode[] = [];
  let end = 0;
  for (const match of code.matchAll(TOKEN)) {
    parts.push(code.slice(end, match.index));
    const tone = match[1] ? "text-success" : match[2] ? "text-sky" : "text-foreground";
    parts.push(
      <span key={match.index} className={tone}>
        {match[0]}
      </span>,
    );
    end = match.index + match[0].length;
  }
  parts.push(code.slice(end));
  return parts;
}

export function CodeBlockPreview() {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState("quiet-hours.tsx");

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-4">
      <CodeBlock
        lineNumbers
        sound
        value={file}
        onValueChange={setFile}
        files={[
          {
            name: "quiet-hours.tsx",
            language: "tsx",
            code: PANEL,
            highlighted: color(PANEL),
            highlightLines: STEPS[step],
          },
          { name: "quiet-hours.css", language: "css", code: STYLES, highlighted: color(STYLES) },
        ]}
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
