"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { type ThemeChoice, ThemeToggle } from "@/components/micro/theme-toggle";

// The demo themes this panel only, so trying it never changes the page around it.
const LIGHT = {
  "--background": "#ffffff",
  "--foreground": "#09090b",
  "--card": "#fcfcfc",
  "--muted-foreground": "#52525b",
  "--border": "rgb(9 9 11 / 0.1)",
  "--border-strong": "rgb(9 9 11 / 0.16)",
  "--surface-2": "#f0f0f1",
  "--surface-3": "#dedee2",
  "--ring": "#09090b",
} as CSSProperties;

const DARK = {
  "--background": "#09090b",
  "--foreground": "#f4f4f5",
  "--card": "#2a2a2f",
  "--muted-foreground": "#a1a1aa",
  "--border": "rgb(255 255 255 / 0.1)",
  "--border-strong": "rgb(255 255 255 / 0.16)",
  "--surface-2": "#18181b",
  "--surface-3": "#2f2f35",
  "--ring": "#fafafa",
} as CSSProperties;

const LEVELS = [38, 64, 46, 82, 58, 92, 70, 50, 76, 60, 40, 66, 88, 54, 72, 44];

export function ThemeTogglePreview() {
  const [choice, setChoice] = useState<ThemeChoice>("system");
  const [deviceIsDark, setDeviceIsDark] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setDeviceIsDark(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const dark = choice === "dark" || (choice === "system" && deviceIsDark);

  return (
    <div
      style={dark ? DARK : LIGHT}
      className="flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-border bg-background p-5 text-foreground transition-[background-color,border-color,color] duration-300"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Night session</p>
          <p className="truncate text-sm text-muted-foreground">Take 4 of 9</p>
        </div>
        <ThemeToggle value={choice} onValueChange={setChoice} sound />
      </div>
      <div aria-hidden="true" className="flex h-20 items-end gap-1.5">
        {LEVELS.map((level, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: the levels are a fixed drawing.
            key={index}
            style={{ height: `${level}%` }}
            className={`flex-1 rounded-full transition-colors duration-300 ${index < 9 ? "bg-foreground" : "bg-surface-3"}`}
          />
        ))}
      </div>
    </div>
  );
}
