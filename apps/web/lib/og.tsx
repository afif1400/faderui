import type { ReactElement, ReactNode } from "react";
import { CARD_FONT, CARD_MONO_FONT } from "@/lib/og-fonts";

export const OG_SIZE = { width: 1200, height: 630 };

// Light tokens from src/styles/globals.css, and the desk and the headline's
// orange from components/app/landing/home/landing-home.css.
const FG = "#09090b";
const MUTED = "#52525b";
const AI = "#f4500f";
const DESK = "linear-gradient(180deg, #f8f8f9 0%, #e5e5e7 100%)";
// Without a spread: satori cuts a shadow that has one off at a visible edge.
const SHADOW = "0 2px 6px rgba(20, 20, 26, 0.08), 0 20px 44px rgba(20, 20, 26, 0.17)";

/**
 * Pictures of the real components in public/og/art: the pieces on the home
 * page's desk after the AI's turn, in the light theme at 2x, without their
 * shadow and on a transparent background. Each with its width, height and
 * corner.
 */
const ART = {
  "agent-status-bar": [464, 64, 32],
  calendar: [300, 294, 24],
  "code-block": [300, 158, 24],
  "color-picker": [300, 227, 24],
  command: [300, 171, 24],
  "image-cropper": [300, 197, 24],
  knob: [140, 155, 24],
  slider: [300, 121, 24],
  "stat-card": [300, 175, 24],
  switch: [140, 155, 24],
  timeline: [300, 176, 24],
  toggle: [300, 86, 24],
  "tool-approval": [300, 200, 24],
} as const;

type ArtName = keyof typeof ART;
export type OgArt = Record<ArtName, string>;
export const OG_ART_NAMES = Object.keys(ART) as ArtName[];

export type OgBackdrop = "home" | "item";

/** The pieces behind the text, back to front: name, left and top. The gap between them is the one of the desk, 20 px. */
const BACKDROPS: Record<OgBackdrop, [ArtName, number, number][]> = {
  /** On all sides of the headline, like the first screen of the home page. */
  home: [
    ["calendar", -190, -98],
    ["stat-card", -190, 216],
    ["tool-approval", -190, 411],
    ["command", 1090, -26],
    ["timeline", 1090, 165],
    ["toggle", 1090, 361],
    ["code-block", 1090, 467],
    ["slider", 130, 394],
    ["knob", 130, 535],
    ["switch", 290, 535],
    ["image-cropper", 450, 394],
    ["color-picker", 770, 394],
    ["agent-status-bar", 368, 302],
  ],
  /** Two columns to the right of the text. */
  item: [
    ["color-picker", 776, -62],
    ["slider", 776, 185],
    ["knob", 776, 326],
    ["switch", 936, 326],
    ["command", 776, 501],
    ["calendar", 1096, -118],
    ["timeline", 1096, 196],
    ["toggle", 1096, 392],
    ["code-block", 1096, 498],
  ],
};

export type OgContent = {
  title: string;
  description: string;
  command: string;
};

/** The wordmark of components/app/chrome/brand-mark.tsx. */
function Wordmark({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: size * 0.24, fontSize: size, lineHeight: 1 }}>
      <div
        style={{
          fontWeight: 600,
          letterSpacing: "-0.035em",
          backgroundImage: `linear-gradient(90deg, ${FG} 22%, rgba(9, 9, 11, 0.38) 100%)`,
          backgroundClip: "text",
          color: "transparent",
        }}
      >
        Fader
      </div>
      <div style={{ letterSpacing: "-0.02em", color: MUTED }}>UI</div>
    </div>
  );
}

/**
 * The desk and its pieces. The build draws each backdrop once and passes the
 * picture to every card on it, because the blurred shadows are slow.
 */
export function cardBackdrop(name: OgBackdrop, art: OgArt): ReactElement {
  return (
    <div style={{ display: "flex", ...OG_SIZE, overflow: "hidden", backgroundImage: DESK }}>
      {BACKDROPS[name].map(([piece, left, top]) => {
        const [width, height, borderRadius] = ART[piece];
        return (
          <div
            key={piece}
            style={{ display: "flex", position: "absolute", left, top, width, height, borderRadius, boxShadow: SHADOW }}
          >
            <img alt="" src={art[piece]} width={width} height={height} />
          </div>
        );
      })}
    </div>
  );
}

/**
 * The backdrop and the text on it. X lays a label over the bottom left corner,
 * so the lowest fifth stays free of text:
 * https://polypane.app/blog/where-to-put-text-so-it-doesnt-overlap-in-the-new-x-twitter-preview
 */
function Canvas({ backdrop, children }: { backdrop: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", ...OG_SIZE, color: FG, fontFamily: CARD_FONT }}>
      <img alt="" src={backdrop} {...OG_SIZE} style={{ position: "absolute", left: 0, top: 0 }} />
      {children}
    </div>
  );
}

/** The site's own card: the headline of the home page, on its desk. */
export function homeCard(backdrop: string): ReactElement {
  return (
    <Canvas backdrop={backdrop}>
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 0,
          top: 42,
          width: OG_SIZE.width,
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <Wordmark size={32} />
        <div
          style={{
            display: "flex",
            marginTop: 18,
            flexDirection: "column",
            alignItems: "center",
            fontSize: 88,
            fontWeight: 600,
            letterSpacing: "-0.05em",
            lineHeight: 1.03,
          }}
        >
          <div style={{ display: "flex", whiteSpace: "pre" }}>
            {"Components "}
            <span style={{ color: AI }}>AI can use.</span>
          </div>
          <div>Changes you can undo.</div>
        </div>
      </div>
    </Canvas>
  );
}

function titleFontSize(title: string) {
  if (title.length <= 8) return 128;
  if (title.length <= 12) return 100;
  if (title.length <= 15) return 84;
  if (title.length <= 20) return 72;
  return 56;
}

/** The card of one component, micro-interaction, sound, list or guide. */
export function itemCard({ title, description, command }: OgContent, backdrop: string): ReactElement {
  const size = titleFontSize(title);
  // The command stays whole, so it runs as printed. It takes two lines to be large enough to read.
  const address = command.slice(command.lastIndexOf(" ") + 1);
  const install = command.slice(0, -address.length);
  const nameStart = address.lastIndexOf("/") + 1;
  return (
    <Canvas backdrop={backdrop}>
      <div style={{ display: "flex", position: "absolute", left: 64, top: 56 }}>
        <Wordmark size={36} />
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 64,
          top: 128,
          width: 660,
          height: 396,
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            // A large letter stands further in than a small one. This puts it over the text below.
            marginLeft: size * -0.05,
            fontSize: size,
            fontWeight: 600,
            letterSpacing: "-0.05em",
            lineHeight: 1,
          }}
        >
          {title}
        </div>
        <div style={{ marginTop: 26, width: 620, fontSize: 27, letterSpacing: "-0.012em", lineHeight: 1.4, color: MUTED }}>
          {description}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 34,
            flexDirection: "column",
            fontFamily: CARD_MONO_FONT,
            fontSize: 20,
            letterSpacing: "-0.02em",
            lineHeight: 1.5,
            color: MUTED,
          }}
        >
          {install ? <div>{`${install}\\`}</div> : null}
          <div style={{ display: "flex" }}>
            <div>{address.slice(0, nameStart)}</div>
            <div style={{ fontWeight: 500, color: FG }}>{address.slice(nameStart)}</div>
          </div>
        </div>
      </div>
    </Canvas>
  );
}
