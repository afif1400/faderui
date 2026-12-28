"use client";

import { useEffect } from "react";

/** Opens the folded part that the address points at. The others stay as they are. */
export function useOpenLinked() {
  useEffect(() => {
    const open = () => {
      const fold = document.getElementById(window.location.hash.slice(1))?.querySelector("details");
      if (fold) fold.open = true;
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
}
