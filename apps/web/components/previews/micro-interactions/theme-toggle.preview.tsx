"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { type ThemeChoice, ThemeToggle } from "@/components/micro/theme-toggle";

const LEVELS = [38, 64, 46, 82, 58, 92, 70, 50, 76, 60, 40, 66, 88, 54, 72, 44];

// The demo is a second control for the site's own theme, the one the header menu
// sets, so the reveal crosses the real page and both controls always agree.
export function ThemeTogglePreview() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  // The saved theme is known only in the browser, so the first render matches the server's.
  useEffect(() => setMounted(true), []);

  return (
    <div className="flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-border bg-background p-5 text-foreground">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Night session</p>
          <p className="truncate text-sm text-muted-foreground">Take 4 of 9</p>
        </div>
        <ThemeToggle
          value={mounted ? ((theme ?? "system") as ThemeChoice) : "system"}
          applyTheme={setTheme}
          sound
        />
      </div>
      <div aria-hidden="true" className="flex h-20 items-end gap-1.5">
        {LEVELS.map((level, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: the levels are a fixed drawing.
            key={index}
            style={{ height: `${level}%` }}
            className={`flex-1 rounded-full ${index < 9 ? "bg-foreground" : "bg-surface-3"}`}
          />
        ))}
      </div>
    </div>
  );
}
