"use client";

import { ScriptOnce } from "@tanstack/react-router";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SoundProvider } from "@/lib/sound";

const STORAGE_KEY = "faderui-sound";
/** The HTML of every page says the sound is on. This runs before the first paint, so CSS knows where it was turned off. */
const BEFORE_PAINT = `try{if(localStorage.getItem("${STORAGE_KEY}")==="off")document.documentElement.dataset.sound="off"}catch{}`;

type SiteSound = {
  enabled: boolean;
  /** Whether the visitor's choice is read. Until then `enabled` is what the server says. */
  known: boolean;
  setEnabled: (enabled: boolean) => void;
};

const SiteSoundContext = createContext<SiteSound>({ enabled: true, known: false, setEnabled: () => undefined });

/**
 * The site's sound setting: on by default, remembered across visits, and fed
 * to Fader UI's SoundProvider so the header toggle mutes every preview at once.
 */
export function SiteSoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState(true);
  const [known, setKnown] = useState(false);

  // Read after mount: the server render can't know the visitor's choice.
  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === "off") setEnabledState(false);
    } catch {
      // Storage can be blocked; sound stays on.
    }
    setKnown(true);
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    setEnabledState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    } catch {
      // Storage can be blocked; the choice lasts for this visit.
    }
  }, []);

  const value = useMemo(() => ({ enabled, known, setEnabled }), [enabled, known, setEnabled]);
  return (
    <SiteSoundContext.Provider value={value}>
      <ScriptOnce>{BEFORE_PAINT}</ScriptOnce>
      <SoundProvider enabled={enabled}>{children}</SoundProvider>
    </SiteSoundContext.Provider>
  );
}

export function useSiteSound() {
  return useContext(SiteSoundContext);
}
