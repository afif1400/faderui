"use client";

import { createContext, type ReactNode, useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { SoundProvider } from "@/lib/sound";

const STORAGE_KEY = "faderui-sound";

type SiteSound = {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
};

const SiteSoundContext = createContext<SiteSound>({ enabled: true, setEnabled: () => undefined });

/** What the visitor chose on an earlier visit. */
function readChoice() {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    // Storage can be blocked; sound stays on.
    return true;
  }
}

/**
 * The site's sound setting: on by default, remembered across visits, and fed
 * to Fader UI's SoundProvider so the header toggle mutes every preview at once.
 */
export function SiteSoundProvider({ children }: { children: ReactNode }) {
  // Known from the first render on. Set after it, the new value would reach parts of
  // the page that have not hydrated yet, and React empties those for a moment.
  const [enabled, setEnabledState] = useState(readChoice);

  const setEnabled = useCallback((next: boolean) => {
    setEnabledState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    } catch {
      // Storage can be blocked; the choice lasts for this visit.
    }
  }, []);

  const value = useMemo(() => ({ enabled, setEnabled }), [enabled, setEnabled]);
  return (
    <SiteSoundContext.Provider value={value}>
      <SoundProvider enabled={enabled}>{children}</SoundProvider>
    </SiteSoundContext.Provider>
  );
}

const noChange = () => () => undefined;

/** The setting, to show and to change. While a page hydrates it says "on", like the server's HTML. */
export function useSiteSound() {
  const { enabled, setEnabled } = useContext(SiteSoundContext);
  const hydrated = useSyncExternalStore(noChange, () => true, () => false);
  return { enabled: enabled || !hydrated, setEnabled };
}
