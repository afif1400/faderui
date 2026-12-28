"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { type ThemeChoice, ThemeToggle } from "@/components/micro/theme-toggle";

/** A second control for the site's own theme, so it always agrees with the header's. */
export function ThemeToggleCell() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  // The saved theme is known only in the browser, so the first render matches the server's.
  useEffect(() => setMounted(true), []);
  return <ThemeToggle value={mounted ? ((theme ?? "system") as ThemeChoice) : "system"} applyTheme={setTheme} sound />;
}
