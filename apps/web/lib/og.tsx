import type { CSSProperties, ReactElement, ReactNode } from "react";
import { CARD_FONT } from "@/lib/og-fonts";
import { findCategory } from "@/lib/registry";

export const OG_SIZE = { width: 1200, height: 630 };

// Dark tokens from src/styles/globals.css, and the copper accent of the home
// page from components/app/landing/home/landing-home.css.
const BG = "#09090b";
const CARD = "#111113";
const FG = "#f4f4f5";
const MUTED = "#a1a1aa";
const INK_3 = "#71717a";
const BORDER_STRONG = "rgba(255, 255, 255, 0.16)";
const COPPER = "#ee8243";
// The copper light, already mixed into BG: see-through stops are rounded twice
// and show as green and red rings.
const LIGHT = `radial-gradient(520px 430px at 920px 325px, #4e2d1c 0%, #261812 46%, ${BG} 100%)`;

const COUNTS = [
  [findCategory("components")?.components.length ?? 0, "components"],
  [findCategory("micro-interactions")?.components.length ?? 0, "micro-interactions"],
  [findCategory("sounds")?.components.length ?? 0, "sounds"],
] as const;

/**
 * Pictures of the real components in public/og/art, taken from their docs
 * previews in the dark theme at 2x with a transparent background. The dock's
 * picture includes its tooltip and shadow. Back to front.
 */
const ART = [
  { name: "command", left: 884, top: 44, width: 410, height: 287, radius: 15 },
  { name: "image-cropper", left: 700, top: 178, width: 436, height: 286, radius: 12 },
  { name: "floating-dock", left: 606, top: 374, width: 624, height: 309, radius: 0 },
] as const;

export type OgArt = Record<(typeof ART)[number]["name"], string>;
export const OG_ART_NAMES = ART.map((art) => art.name);

export type OgContent = {
  title: string;
  description: string;
  label: string;
  command: string;
};

const clipToText = (gradient: string): CSSProperties => ({
  backgroundImage: gradient,
  backgroundClip: "text",
  color: "transparent",
});

/** The wordmark of components/app/chrome/brand-mark.tsx. */
function Wordmark({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: size * 0.26, fontSize: size, lineHeight: 1 }}>
      <div
        style={{
          fontWeight: 600,
          letterSpacing: "-0.035em",
          ...clipToText(`linear-gradient(90deg, ${FG} 22%, rgba(244, 244, 245, 0.38) 100%)`),
        }}
      >
        Fader
      </div>
      <div style={{ letterSpacing: "-0.02em", color: MUTED }}>UI</div>
    </div>
  );
}

/**
 * What every card shares: the light and the components. The build draws it once
 * and passes the picture to each card, because the blurred shadows are slow.
 */
export function cardBackdrop(art: OgArt): ReactElement {
  return (
    <div style={{ display: "flex", ...OG_SIZE, overflow: "hidden", backgroundImage: LIGHT }}>
      {ART.map(({ name, left, top, width, height, radius }) => (
        <div
          key={name}
          style={{
            display: "flex",
            position: "absolute",
            left,
            top,
            width,
            height,
            borderRadius: radius,
            ...(radius ? { boxShadow: "0 30px 70px rgba(0, 0, 0, 0.8), 0 8px 24px rgba(0, 0, 0, 0.55)" } : {}),
          }}
        >
          <img alt="" src={art[name]} width={width} height={height} />
        </div>
      ))}
    </div>
  );
}

/**
 * The backdrop with a column of text on its left. X lays a label over the
 * bottom left corner, so the lowest fifth stays free of text:
 * https://polypane.app/blog/where-to-put-text-so-it-doesnt-overlap-in-the-new-x-twitter-preview
 */
function Canvas({ backdrop, children }: { backdrop: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", ...OG_SIZE, color: FG, fontFamily: CARD_FONT }}>
      <img alt="" src={backdrop} {...OG_SIZE} style={{ position: "absolute", left: 0, top: 0 }} />
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 72,
          top: 64,
          width: 604,
          height: 440,
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** The site's own card: the home page headline and what the library holds. */
export function homeCard(backdrop: string): ReactElement {
  return (
    <Canvas backdrop={backdrop}>
      <Wordmark size={46} />
      <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
        <div
          style={{
            whiteSpace: "pre",
            fontSize: 71,
            fontWeight: 600,
            letterSpacing: "-0.045em",
            lineHeight: 1.05,
            ...clipToText(`linear-gradient(180deg, #ffffff 0%, ${FG} 54%, ${MUTED} 100%)`),
          }}
        >
          {"Animated React UI,\nbuilt for people\nand agents."}
        </div>
        <div style={{ display: "flex", fontSize: 24, letterSpacing: "-0.01em", color: MUTED }}>
          {COUNTS.map(([count, name], index) => (
            <div key={name} style={{ display: "flex" }}>
              {index ? <div style={{ margin: "0 11px", color: INK_3 }}>·</div> : null}
              <div style={{ marginRight: 7, fontWeight: 500, color: FG }}>{count}</div>
              <div>{name}</div>
            </div>
          ))}
        </div>
      </div>
    </Canvas>
  );
}

function titleFontSize(title: string) {
  if (title.length <= 8) return 96;
  if (title.length <= 12) return 84;
  if (title.length <= 16) return 72;
  if (title.length <= 24) return 60;
  return 48;
}

/** The card of one component, micro-interaction, sound, list or guide. */
export function itemCard({ title, description, label, command }: OgContent, backdrop: string): ReactElement {
  // The command stays whole, scheme included, so it runs as printed.
  const slugStart = command.lastIndexOf("/") + 1;
  return (
    <Canvas backdrop={backdrop}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Wordmark size={34} />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            padding: "7px 15px",
            borderRadius: 999,
            background: CARD,
            border: `1px solid ${BORDER_STRONG}`,
            fontSize: 18,
            fontWeight: 500,
          }}
        >
          <div style={{ display: "flex", width: 8, height: 8, borderRadius: 999, background: COPPER }} />
          <div>{label}</div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            fontSize: titleFontSize(title),
            fontWeight: 600,
            letterSpacing: "-0.045em",
            lineHeight: 1.05,
            color: "#ffffff",
          }}
        >
          {title}
        </div>
        <div style={{ marginTop: 20, width: 560, fontSize: 23, lineHeight: 1.45, color: MUTED }}>{description}</div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            alignSelf: "flex-start",
            marginTop: 34,
            height: 52,
            padding: "0 22px",
            borderRadius: 999,
            background: CARD,
            border: `1px solid ${BORDER_STRONG}`,
            fontSize: 15,
            whiteSpace: "nowrap",
            color: MUTED,
          }}
        >
          <div style={{ marginRight: 10, fontWeight: 500, color: COPPER }}>$</div>
          <div>{command.slice(0, slugStart)}</div>
          <div style={{ fontWeight: 500, color: FG }}>{command.slice(slugStart)}</div>
        </div>
      </div>
    </Canvas>
  );
}
