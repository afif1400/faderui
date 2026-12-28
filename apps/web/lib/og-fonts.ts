import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Geist and Geist Mono, the site's typefaces, for the social cards. Satori
 * needs static files (WOFF works, WOFF2 does not), so these live in
 * public/og/fonts instead of coming from the variable fontsource packages the
 * site uses. Build scripts only.
 */
export const CARD_FONT = "Geist";
export const CARD_MONO_FONT = "Geist Mono";

const FILES = [
  [CARD_FONT, 400, "Geist-Regular"],
  [CARD_FONT, 600, "Geist-SemiBold"],
  [CARD_MONO_FONT, 400, "GeistMono-Regular"],
  [CARD_MONO_FONT, 500, "GeistMono-Medium"],
] as const;

export function loadCardFonts() {
  return Promise.all(
    FILES.map(async ([name, weight, file]) => ({
      name,
      data: await readFile(path.join("public/og/fonts", `${file}.woff`)),
      weight,
      style: "normal" as const,
    })),
  );
}
