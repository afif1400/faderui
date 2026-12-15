"use client";

import { useEffect, useState } from "react";
import { type ThemeChoice, ThemeToggle } from "@/components/micro/theme-toggle";

const STORAGE_KEY = "theme";

/** Puts the theme on the page: the choice itself, or what the device asks for. */
function applyTheme(choice: ThemeChoice) {
  const dark =
    choice === "dark" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export function AppearanceSetting() {
  const [choice, setChoice] = useState<ThemeChoice>("system");

  // Read the saved choice after the first render, so server and client agree.
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") setChoice(saved);
  }, []);

  // Apply the choice, and follow the device for as long as it is "system".
  useEffect(() => {
    applyTheme(choice);
    if (choice !== "system") return;
    const device = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => applyTheme("system");
    device.addEventListener("change", follow);
    return () => device.removeEventListener("change", follow);
  }, [choice]);

  return (
    <ThemeToggle
      value={choice}
      onValueChange={(next) => {
        setChoice(next);
        localStorage.setItem(STORAGE_KEY, next);
      }}
    />
  );
}
