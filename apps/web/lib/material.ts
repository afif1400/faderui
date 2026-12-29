/**
 * What a surface is made of: thin layers of light and shadow laid over the
 * surface's own colour, so a hover colour, a theme or an app's own `bg-*`
 * class still shows through. They never set a size or a corner; those belong
 * to the component.
 */

/** The shadow of a neutral part, for one whose background image is already taken. */
export const LIT_SHADOW = [
  "shadow-[0_1px_1px_rgb(9_9_11/0.05),0_2px_5px_-1px_rgb(9_9_11/0.09)]",
  "dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_1px_2px_rgb(0_0_0/0.5),0_4px_8px_-3px_rgb(0_0_0/0.6)]",
].join(" ");

/** Light on a neutral part, over whatever colour it has. */
export const LIT = `bg-origin-border dark:bg-[linear-gradient(180deg,rgb(255_255_255/0.075),rgb(255_255_255/0.03))] ${LIT_SHADOW}`;

/** A small raised part: a neutral button, a chip, an avatar. */
export const CHIP = `border border-border bg-popover ${LIT}`;

/** The one control to press, on the primary colour: a bright top edge, the full colour below it. */
export const KEY = [
  "bg-origin-border bg-[linear-gradient(180deg,rgb(255_255_255/0.15),transparent_70%)]",
  "shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_1px_2px_rgb(9_9_11/0.25),0_6px_12px_-5px_rgb(9_9_11/0.4)]",
  "dark:bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.13))]",
  "dark:shadow-[inset_0_-1px_0_rgb(0_0_0/0.12),0_1px_2px_rgb(0_0_0/0.5),0_6px_14px_-5px_rgb(0_0_0/0.7)]",
].join(" ");

/** The same light on a red control. It ends above the label, so white text keeps its contrast. */
export const KEY_RED = [
  "bg-origin-border bg-[linear-gradient(180deg,rgb(255_255_255/0.24),transparent_36%)]",
  "shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_2px_rgb(9_9_11/0.25),0_6px_12px_-5px_rgb(9_9_11/0.4)]",
].join(" ");

/** A sheet that waits for the person: it stands up from the page. */
export const RAISED = [
  "border border-border bg-popover bg-origin-border",
  "shadow-[0_1px_1px_rgb(9_9_11/0.05),0_4px_8px_-3px_rgb(9_9_11/0.05),0_14px_28px_-16px_rgb(9_9_11/0.12),0_32px_56px_-36px_rgb(9_9_11/0.14)]",
  "dark:bg-[linear-gradient(180deg,rgb(255_255_255/0.055),rgb(255_255_255/0.025))]",
  "dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_2px_4px_rgb(0_0_0/0.4),0_16px_32px_-12px_rgb(0_0_0/0.7),0_40px_64px_-32px_rgb(0_0_0/0.9)]",
].join(" ");

/** A tray cut into a sheet: shaded under its top edge. */
export const WELL = [
  "border border-border/70 bg-[color-mix(in_oklab,var(--surface-2)_75%,var(--popover))] shadow-[inset_0_1px_2px_rgb(9_9_11/0.05)]",
  "dark:bg-[color-mix(in_oklab,var(--background)_70%,var(--popover))] dark:shadow-[inset_0_1px_3px_rgb(0_0_0/0.6)]",
].join(" ");
