import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";

// Panels of the disclosures on UI SDK (collapsible, accordion and the
// agent components' details). UI SDK shows and hides each panel, so the panel
// opens and closes with CSS on `data-starting-style` / `data-ending-style` from
// the accordion tokens, and UI SDK waits for that before it hides the panel.
// Rest values are written out, and under reduced motion only opacity changes;
// those durations carry `!` because globals.css zeroes every transition there.
//
// Each trigger takes `aria-controls` on its render element, the one place an
// author value outranks UI SDK's: on the server UI SDK names a panel id it does
// not render (`ui-sdk-…-panel` beside our `…-content`), or none for a closed
// panel, until it corrects the reference after hydration.

/** A panel that grows to its measured height. Takes the class that reads UI SDK's height variable. */
const heightPanel = (height: string) =>
  cn(
    "group/panel overflow-hidden",
    // `--follow-height` (see followContentHeight) is the panel's own: a panel
    // inside another must not take the outer one's, or each would grow the
    // other without end.
    "[--follow-height:initial]",
    height,
    "[transition-property:height] [transition-duration:var(--accordion-spring-duration)] [transition-timing-function:var(--accordion-spring)]",
    // The exit ends a hair off the entrance's start (0.01px), so a close during
    // the opening runs its own exit: `--follow-height` keeps UI SDK's measured
    // height (`panel.js:98`) from restarting the transition, and ending on 0 the
    // browser would play a shortened reverse of the opening.
    "motion-safe:data-starting-style:[height:0] motion-safe:data-ending-style:[height:0.01px]",
    "data-ending-style:[transition-duration:var(--accordion-exit-ms)] data-ending-style:[transition-timing-function:var(--ease-fader-out)]",
    // A panel that closes because another opened (`data-swap`) shrinks on the
    // entrance's spring, so the two heights move together and the rows under
    // it travel one way instead of jumping up and dropping back.
    "data-swap:data-ending-style:[transition-duration:var(--accordion-spring-duration)] data-swap:data-ending-style:[transition-timing-function:var(--accordion-spring)]",
    // Under reduced motion a panel takes its height at once as it opens, and
    // gives it up at once as it closes: the rows below move once.
    // Kept through the content's fade, a swapped-out panel pushed the rows down
    // and then let them back up when the fade ended.
    "motion-reduce:data-ending-style:[height:0]",
  );

// The height classes are written out whole: Tailwind only emits classes it finds in the source.

/** A collapsible's panel. */
export const COLLAPSIBLE_PANEL_CLASS = heightPanel("[height:var(--follow-height,var(--collapsible-panel-height))]");

/** An accordion item's panel. */
export const ACCORDION_PANEL_CLASS = heightPanel("[height:var(--follow-height,var(--accordion-panel-height))]");

/** True while a height transition is running on the element, or anywhere inside it. */
const movesHeight = (element: HTMLElement, subtree: boolean) =>
  element.getAnimations?.({ subtree }).some((each) => (each as CSSTransition).transitionProperty === "height" && each.playState === "running") ??
  false;

/**
 * Ref callback for the box that holds a height panel's content, as the
 * panel's only child: content that grows or shrinks while the panel opens or
 * while it is open glides to its new height. UI SDK measures
 * the content once, when the panel starts to open (`panel.js:81`), then leaves
 * the height at `auto`: new content was cut off until the opening ended and
 * then jumped, and a change while open snapped.
 *
 * So while the panel is open its height is pinned to the content's, never
 * `auto`: `--follow-height` is set when it opens and on every resize, and it
 * outranks UI SDK's height. A change in the opening's first frame lands under
 * the starting style's height 0, so the entrance runs to the new height. At a
 * close it keeps its last value: UI SDK reads the computed height to start the
 * exit (`panel.js:97`, again at `:118` when the content changed), and content
 * that grew in the close's own task has not been followed yet, so the exit
 * starts from the height the panel showed. A reopen measures afresh.
 */
export function followContentHeight(box: HTMLElement | null) {
  const panel = box?.parentElement;
  if (!box || !panel || typeof ResizeObserver === "undefined") return;
  const follow = () => {
    if (!panel.hasAttribute("data-open")) {
      panel.style.transitionProperty = "";
      return;
    }
    // A panel inside this one that is moving its own height resizes the box on
    // every frame. Gliding after it, this panel's transition restarted each
    // frame and fell behind, so the inner content stayed cut off, and out of a
    // pointer's reach, for about half a second. It keeps up frame by frame
    // instead, unless it is still moving itself.
    panel.style.transitionProperty = movesHeight(box, true) && !movesHeight(panel, false) ? "none" : "";
    panel.style.setProperty("--follow-height", getComputedStyle(box).height);
  };
  const resized = new ResizeObserver(follow);
  const opened = new MutationObserver(follow);
  resized.observe(box);
  opened.observe(panel, { attributeFilter: ["data-open"] });
  return () => {
    resized.disconnect();
    opened.disconnect();
  };
}

/**
 * The content inside a height panel: it rises into place and fades in, and
 * fades out as the panel closes. UI SDK measures the panel's scrollHeight with
 * the starting style on, so put this inside an `overflow-clip` box or the rise
 * adds to the measured height.
 */
export const PANEL_CONTENT_CLASS = cn(
  "[translate:0_0] [transition-property:opacity,translate]",
  "[transition-duration:var(--accordion-spring-duration)] [transition-timing-function:var(--accordion-spring)]",
  "group-data-starting-style/panel:opacity-0 motion-safe:group-data-starting-style/panel:[translate:0_var(--accordion-rise)]",
  // The exit ends a hair off the entrance's start (translate 0 0.01px, opacity
  // 0.001), so a close during the opening starts its own exit-length
  // transition: ending on the start value, the browser would play a shortened
  // reverse of the opening instead.
  "group-data-ending-style/panel:[opacity:0.001] motion-safe:group-data-ending-style/panel:[translate:0_0.01px]",
  "group-data-ending-style/panel:[transition-duration:var(--accordion-exit-ms)] group-data-ending-style/panel:[transition-timing-function:var(--ease-fader-out)]",
  "motion-reduce:[transition-duration:var(--accordion-spring-duration)]!",
  "motion-reduce:group-data-ending-style/panel:[transition-duration:var(--accordion-exit-ms)]!",
);

/**
 * The agent components' details: a clip, a fade and a short drop, never an
 * animated height. The box takes its height as soon as it opens and gives it
 * up once the closing reveal has played.
 */
export const AGENT_PANEL_CLASS = cn(
  "origin-top overflow-hidden opacity-100 [translate:0_0] [clip-path:inset(0_0_0%_0)]",
  "[transition-property:opacity,clip-path,translate]",
  "[transition-duration:var(--accordion-spring-duration)] [transition-timing-function:var(--accordion-spring)]",
  "data-starting-style:opacity-0 data-ending-style:[opacity:0.001]",
  "motion-safe:data-starting-style:[clip-path:inset(0_0_100%_0)] motion-safe:data-starting-style:[translate:0_calc(var(--accordion-rise)*-1)]",
  // The exit ends a hair off the entrance's start, so a close during the
  // opening starts its own exit-length transition: ending on the start value,
  // the browser would play a shortened reverse of the opening instead.
  "motion-safe:data-ending-style:[clip-path:inset(0_0_99.9%_0)] motion-safe:data-ending-style:[translate:0_calc(var(--accordion-rise)*-1_+_0.01px)]",
  "data-ending-style:[transition-duration:var(--accordion-exit-ms)] data-ending-style:[transition-timing-function:var(--ease-fader-out)]",
  "motion-reduce:[transition-duration:var(--accordion-spring-duration)]!",
  "motion-reduce:data-ending-style:[transition-duration:var(--accordion-exit-ms)]!",
);

/**
 * Applies an open change UI SDK asks for to state the component holds. An
 * agent's change must commit before UI SDK checks that it took.
 */
export function applyOpenChange<T>(set: (value: T) => void, value: T, details: { source: string }) {
  if (details.source === "agent") flushSync(() => set(value));
  else set(value);
}

/**
 * `inert` for a panel UI SDK shows and hides, from the props UI SDK renders
 * the panel with (pass it in the panel's `render` function): on exactly while
 * UI SDK has the panel `hidden`, so a closed panel is inert, in the
 * server's HTML too. UI SDK's exit sets `inert` itself while it plays.
 *
 * React must not write `inert` while an exit runs. UI SDK's exit, when it is
 * reset, puts back whatever `inert` the panel had when the exit began, and
 * the reset runs again on the next open (`presence.js:140`, `:156`;
 * `panel.js` keeps the exit's stop after it finishes). The exit can begin a
 * second time for one close (`panel.js:113-119`, when the content's height
 * changes before the microtask), so an `inert` React wrote just after the
 * close was put back on the reopened panel. `hidden` comes only once the exit
 * has played (`collapsible.js:154`, `accordion.js:403`).
 */
export const inertWhileHidden = (props: { hidden?: unknown }) => (props.hidden === undefined ? undefined : true);
