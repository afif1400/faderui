import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Fonts for the social cards, matching the site: Bricolage Grotesque for
 * titles, Instrument Sans for everything else. Satori needs static files
 * (WOFF works, WOFF2 does not), so these live in public/og/fonts instead of
 * coming from the variable fontsource packages the site uses. Build scripts
 * only.
 */
export const CARD_TITLE_FONT = "Bricolage Grotesque";
export const CARD_TEXT_FONT = "Instrument Sans";

export async function loadCardFonts() {
  const read = (file: string) => readFile(path.join("public/og/fonts", file));
  const [regular, medium, title] = await Promise.all([
    read("InstrumentSans-Regular.woff"),
    read("InstrumentSans-Medium.woff"),
    read("BricolageGrotesque-Bold.woff"),
  ]);
  return [
    { name: CARD_TEXT_FONT, data: regular, weight: 400 as const, style: "normal" as const },
    { name: CARD_TEXT_FONT, data: medium, weight: 500 as const, style: "normal" as const },
    { name: CARD_TITLE_FONT, data: title, weight: 700 as const, style: "normal" as const },
  ];
}
