import type { ReactElement } from "react";
import { CARD_TEXT_FONT, CARD_TITLE_FONT } from "@/lib/og-fonts";
import { SITE_URL } from "@/lib/site";

export const OG_SIZE = { width: 1200, height: 630 };

// The site's light palette (src/styles/globals.css) as the hex values Satori needs.
const PAPER = "#fbfcff";
const INK = "#0e163d";
const MUTED = "#566286";
const BLUE = "#1f3dff";

type OgOptions = {
  title?: string;
  description?: string;
  label?: string;
  command?: string;
  logoSrc?: string;
  homepage?: boolean;
};

// Keep text live so registry pages share the artwork without baking in titles.
export function ogImage({
  title = "Fader UI",
  description = "Animated components. Ready to make yours.",
  label = "Motion components",
  command,
  logoSrc = `${SITE_URL}/mark.png`,
  homepage = true,
}: OgOptions = {}): ReactElement {
  const size = homepage ? 104 : title.length > 28 ? 54 : 68;
  const titleStyle = { display: "flex", fontSize: size, fontFamily: CARD_TITLE_FONT, fontWeight: 700, letterSpacing: "-0.035em", lineHeight: 1 } as const;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: PAPER, color: INK, fontFamily: CARD_TEXT_FONT }}>
      <img src={logoSrc} alt="" width={56} height={56} style={{ position: "absolute", left: 72, top: 56 }} />
      <div style={{ position: "absolute", left: 72, bottom: 76, width: 760, display: "flex", flexDirection: "column", gap: homepage ? 18 : 20 }}>
        {!homepage && <div style={{ display: "flex", fontSize: 20, color: MUTED }}>Fader UI / {label}</div>}
        {/* The site's headline trails: three outlined copies stepping back from the title. */}
        <div style={{ display: "flex", position: "relative" }}>
          {[3, 2, 1].map((step) => (
            <div key={step} style={{ ...titleStyle, position: "absolute", left: step * size * -0.16, top: step * size * -0.12, color: "transparent", WebkitTextStroke: `1.5px ${BLUE}`, opacity: 0.42 / step }}>{title}</div>
          ))}
          <div style={titleStyle}>{title}</div>
        </div>
        <div style={{ display: "flex", fontSize: homepage ? 27 : 24, lineHeight: 1.4, color: homepage ? INK : MUTED }}>{description}</div>
        {!homepage && command && <div style={{ display: "flex", fontSize: 16, color: MUTED, marginTop: 4 }}>{command}</div>}
      </div>
    </div>
  );
}
