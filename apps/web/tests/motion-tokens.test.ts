import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { spring } from "motion";
import * as tokens from "@/lib/ease";
import { cssProperty, cssValue, MOTION_CSS, MOTION_CSS_VARS, springCss } from "@/lib/motion-css";
import { buildThemeItem, usesTheme } from "@/lib/theme-registry";

// The motion tokens are defined once in lib/ease.ts. Motion React reads them as
// they are; CSS reads the custom properties derived from them. These checks
// hold the two forms to each other and to the stylesheets that carry them.

const REST = 0.005;
const SPRINGS = Object.entries(tokens).filter(
  ([, value]) => typeof value === "object" && !Array.isArray(value),
) as [string, Parameters<typeof springCss>[0]][];

const cssName = cssProperty;
const points = (easing: string) => easing.replace(/^linear\(|\)$/g, "").split(", ").map(Number);

/** Where Motion's own spring for a token is at `ms`, run past its usual stopping point. */
function motionAt(token: Parameters<typeof springCss>[0], ms: number) {
  return spring({ keyframes: [0, 1], ...token, restDelta: 1e-6, restSpeed: 1e-6 }).next(ms).value;
}

test("the theme leaves Tailwind's own ease-in, ease-out and ease-in-out curves alone", () => {
  for (const name of ["--ease-in", "--ease-out", "--ease-in-out"]) expect(MOTION_CSS_VARS).not.toHaveProperty(name);
  const theme = buildThemeItem().cssVars.theme as Record<string, string>;
  for (const name of ["ease-in", "ease-out", "ease-in-out"]) expect(theme).not.toHaveProperty(name);
  expect(theme["ease-fader-in-out"]).toBe("cubic-bezier(0.45, 0, 0.2, 1)");
});

test("a spring with no bounce never overshoots in its CSS easing", () => {
  const values = points(springCss({ visualDuration: 0.3, bounce: 0 }).easing);
  for (const [index, value] of values.entries()) {
    expect(value).toBeLessThanOrEqual(1);
    if (index > 0) expect(value).toBeGreaterThanOrEqual(values[index - 1]);
  }
});

test("each spring's CSS duration ends where the spring stays within 0.5% of rest", () => {
  expect(SPRINGS.length).toBeGreaterThan(0);
  for (const [name, token] of SPRINGS) {
    const ms = Number.parseFloat(MOTION_CSS_VARS[`${cssName(name)}-duration`]);
    expect(Math.abs(motionAt(token, ms - 10) - 1), `${name} at ${ms - 10} ms`).toBeGreaterThan(REST);
    for (let t = ms; t <= ms * 4; t += 5) {
      expect(Math.abs(motionAt(token, t) - 1), `${name} at ${t} ms`).toBeLessThanOrEqual(REST);
    }
  }
});

test("each spring's CSS easing traces the Motion spring of the same token", () => {
  for (const [name, token] of SPRINGS) {
    const values = points(MOTION_CSS_VARS[cssName(name)]);
    const ms = Number.parseFloat(MOTION_CSS_VARS[`${cssName(name)}-duration`]);
    const step = ms / (values.length - 1);
    expect(values.at(-1)).toBe(1);
    for (const [index, value] of values.slice(0, -1).entries()) {
      expect(value, `${name} at ${index * step} ms`).toBeCloseTo(motionAt(token, index * step), 3);
    }
  }
});

test("every token has a CSS custom property", () => {
  for (const [name, value] of Object.entries(tokens)) {
    if (typeof value === "string") continue;
    expect(MOTION_CSS_VARS, name).toHaveProperty(cssName(name));
  }
  expect(MOTION_CSS_VARS["--ease-fader-out"]).toBe("cubic-bezier(0.22, 1, 0.36, 1)");
  expect(tokens.EASE_OUT_CSS).toBe(MOTION_CSS_VARS["--ease-fader-out"]);
  expect(MOTION_CSS_VARS["--popup-exit-ms"]).toBe("140ms");
  expect(MOTION_CSS_VARS["--popup-offset"]).toBe("8px");
  expect(MOTION_CSS_VARS["--popup-blur"]).toBe("6px");
  expect(MOTION_CSS_VARS["--press-scale"]).toBe("0.96");
  expect(MOTION_CSS_VARS["--switch-stretch"]).toBe("0.25");
});

test("the site stylesheet's motion block is exactly the token file's CSS form", () => {
  const css = readFileSync(path.resolve(import.meta.dir, "../src/styles/globals.css"), "utf8");
  const block = css.match(/\/\* Motion tokens[^\n]*\n([\s\S]*?)\n\n/)?.[1];
  expect(MOTION_CSS).toContain("--popup-spring");
  expect(block, `Replace the motion block in globals.css with:\n${MOTION_CSS}\n`).toBe(MOTION_CSS);
});

test("the popup spring's CSS easing first reaches its target near its visual duration", () => {
  const values = points(MOTION_CSS_VARS["--popup-spring"]);
  const first = values.findIndex((value) => value >= 1) * 10;
  expect(first).toBeGreaterThan(tokens.POPUP_SPRING.visualDuration * 1000 - 60);
  expect(first).toBeLessThanOrEqual(tokens.POPUP_SPRING.visualDuration * 1000);
});

test("the theme registry item carries every motion custom property", () => {
  const theme = buildThemeItem().cssVars.theme as Record<string, string>;
  expect(Object.keys(MOTION_CSS_VARS)).toContain("--popup-spring");
  for (const [name, value] of Object.entries(MOTION_CSS_VARS)) expect(theme[name.slice(2)], name).toBe(value);
});

test("a component that reads a motion custom property installs the theme with it", () => {
  expect(usesTheme([`<div style={{ transitionDuration: "var(--popup-exit-ms)" }} />`])).toBe(true);
  expect(usesTheme([`<div className="ease-(--popup-spring)" />`])).toBe(true);
  expect(usesTheme([`<div className="flex" />`])).toBe(false);
});

test("a component's own variable that only starts like a motion token does not install the theme", () => {
  expect(usesTheme([`<div style={{ "--tooltip-offset-x": "4px" }} />`])).toBe(false);
  expect(usesTheme([`<div style={{ transitionDuration: "var(--popup-spring-duration)" }} />`])).toBe(true);
});

test("a spring that never settles is rejected instead of sampled forever", () => {
  expect(() => springCss({ stiffness: 100, damping: 0, mass: 1 })).toThrow("never settles");
});

test("a number token whose name gives no unit is rejected", () => {
  expect(() => cssValue("DRAWER_DISTANCE", 24)).toThrow("DRAWER_DISTANCE");
  expect(cssValue("POPUP_EXIT_MS", 140)).toBe("140ms");
  expect(cssValue("PRESS_SCALE", 0.96)).toBe("0.96");
});
