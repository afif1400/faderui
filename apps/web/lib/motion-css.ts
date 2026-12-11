import { spring } from "motion";
import * as tokens from "@/lib/ease";

// The CSS form of the motion tokens in lib/ease.ts, for elements that animate
// with CSS instead of Motion React. THEME_CSS (and through it the `theme`
// registry item) declares these; globals.css carries the same block for the
// site, which tests/motion-tokens.test.ts holds equal.

type Spring = { stiffness: number; damping: number; mass: number } | { visualDuration: number; bounce: number };

const SAMPLE_MS = 10;
/** A spring's CSS form ends once it stays this close to rest, not at full settle. */
const REST = 0.005;
/** No real token runs this long; past it the spring is taken to never settle. */
const MAX_MS = 10_000;

/** A spring as a CSS `linear()` easing sampled every 10 ms, plus its duration in ms. */
export function springCss(token: Spring) {
  // Motion's default rest thresholds end a spring early; tighter ones show where it really settles.
  const generator = spring({ keyframes: [0, 1], ...token, restDelta: 1e-6, restSpeed: 1e-6 });
  const values: number[] = [];
  let lastOutside = 0;
  for (let t = 0; t - lastOutside * SAMPLE_MS < 1000; t += SAMPLE_MS) {
    if (t > MAX_MS) throw new Error(`A spring that never settles has no CSS form: ${JSON.stringify(token)}`);
    const { value } = generator.next(t);
    values.push(value);
    if (Math.abs(value - 1) > REST) lastOutside = values.length - 1;
  }
  const kept = values.slice(0, lastOutside + 1).map((value) => Math.round(value * 1000) / 1000);
  return { easing: `linear(${[...kept, 1].join(", ")})`, ms: (lastOutside + 1) * SAMPLE_MS };
}

/** A number token as a CSS value. The unit comes from the end of the token's name. */
export function cssValue(name: string, value: number) {
  if (/_MS$/.test(name)) return `${value}ms`;
  if (/_(OFFSET|BLUR|RISE)$/.test(name)) return `${value}px`;
  if (/_(SCALE|STRETCH|SQUASH)$/.test(name)) return `${value}`;
  throw new Error(`${name} has no unit: end the name in _MS, _OFFSET, _BLUR, _RISE, _SCALE, _STRETCH or _SQUASH`);
}

/**
 * Tailwind v4 already owns `--ease-in`, `--ease-out` and `--ease-in-out` (the
 * `ease-in`, `ease-out` and `ease-in-out` utilities). Fader UI's curves take
 * their own names so installing the theme never retunes those across an app.
 */
const TAILWIND_EASES: Record<string, string> = {
  "--ease-in": "--ease-fader-in",
  "--ease-out": "--ease-fader-out",
  "--ease-in-out": "--ease-fader-in-out",
};

/** A token's CSS custom property: `POPUP_EXIT_MS` is `--popup-exit-ms`, `EASE_OUT` is `--ease-fader-out`. */
export function cssProperty(name: string) {
  const property = `--${name.toLowerCase().replaceAll("_", "-")}`;
  return TAILWIND_EASES[property] ?? property;
}

/** Every token as CSS custom properties (see cssProperty); a spring adds `--<name>-duration`. */
function cssVars() {
  const vars: Record<string, string> = {};
  for (const [name, value] of Object.entries(tokens)) {
    const property = cssProperty(name);
    if (typeof value === "number") vars[property] = cssValue(name, value);
    else if (typeof value !== "object") continue;
    else if ("length" in value) vars[property] = `cubic-bezier(${value.join(", ")})`;
    else {
      const { easing, ms } = springCss(value);
      vars[property] = easing;
      vars[`${property}-duration`] = `${ms}ms`;
    }
  }
  return vars;
}

export const MOTION_CSS_VARS = cssVars();

/** MOTION_CSS_VARS as declarations, one per line, for a stylesheet. */
export const MOTION_CSS = Object.entries(MOTION_CSS_VARS)
  .map(([name, value]) => `    ${name}: ${value};`)
  .join("\n");
