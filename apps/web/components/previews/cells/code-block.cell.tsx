"use client";

import { CodeBlock } from "@/components/ui/code-block";
import { useHighlightedCode } from "@/lib/hooks/use-highlighted-code";

export function CodeBlockCell() {
  const files = useHighlightedCode([
    {
      name: "agent.ts",
      language: "ts",
      highlightLines: [4],
      code: `const agent = createAgent();

agent.snapshot();
await agent.act({ steps });
`,
    },
  ]);
  return <CodeBlock files={files} />;
}
