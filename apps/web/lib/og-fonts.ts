import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Geist, the site's typeface, for the social cards. Satori needs static files
 * (WOFF works, WOFF2 does not), so these live in public/og/fonts instead of
 * coming from the variable fontsource package the site uses. Build scripts
 * only.
 */
export const CARD_FONT = "Geist";

export async function loadCardFonts() {
  const read = (file: string) => readFile(path.join("public/og/fonts", file));
  const [regular, medium, semibold] = await Promise.all([
    read("Geist-Regular.woff"),
    read("Geist-Medium.woff"),
    read("Geist-SemiBold.woff"),
  ]);
  return [
    { name: CARD_FONT, data: regular, weight: 400 as const, style: "normal" as const },
    { name: CARD_FONT, data: medium, weight: 500 as const, style: "normal" as const },
    { name: CARD_FONT, data: semibold, weight: 600 as const, style: "normal" as const },
  ];
}
