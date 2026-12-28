"use client";

import { Terminal } from "@/components/ui/terminal";

export function TerminalCell() {
  return (
    <Terminal
      title="atlas"
      typingSpeed={16}
      session={[
        { command: "bun run test", output: ["✓ 848 tests passed"], exitCode: 0 },
      ]}
    />
  );
}
