"use client";

import { Terminal, type TerminalStep } from "@/components/ui/terminal";

const SESSION: TerminalStep[] = [
  {
    command: "npx shadcn@latest add https://faderui.pages.dev/r/terminal.json",
    output: ["✔ Checking registry.", "✔ Installing dependencies.", "✔ Created 1 file:", "  - components/ui/terminal.tsx"],
    exitCode: 0,
  },
  {
    command: "bun run typecheck",
    output: ["src/app/page.tsx(12,7): error TS2322: Type 'string' is not assignable to type 'number'."],
    exitCode: 2,
  },
  {
    command: "bun run typecheck && bun run build",
    output: ["✓ 214 modules transformed.", "✓ built in 1.42s"],
    exitCode: 0,
  },
];

export function TerminalPreview() {
  return <Terminal title="zsh · ~/projects/atlas" session={SESSION} className="max-w-xl" />;
}
