import { frameData, MotionGlobalConfig, NativeAnimation } from "motion/react";

/**
 * One speed for every animation on the page, for the docs site's Speed control.
 * No component changes: it moves Motion onto a scaled clock and stretches every
 * Web Animation (CSS transitions, CSS animations, Motion's hardware-accelerated
 * ones) in place. Nothing is patched until the first call with a factor other
 * than 1; after that the clock stays installed so a later change never jumps.
 */

export const MIN_MOTION_SPEED = 0.1;
export const MAX_MOTION_SPEED = 2;

type Timing = { duration: number; delay: number; endDelay: number };

let requested = 1;
let applied = 1;
let installed = false;
let sweeping = false;
let anchorReal = 0;
let anchorVirtual = 0;
const stretched = new WeakMap<Animation, { timing: Timing; scale: number }>();

const virtualAt = (real: number) => anchorVirtual + (real - anchorReal) * applied;
const realAt = (virtual: number) => anchorReal + (virtual - anchorVirtual) / applied;

export function getMotionSpeed() {
  return requested;
}

export function setMotionSpeed(factor: number) {
  requested = Number.isFinite(factor) ? Math.min(MAX_MOTION_SPEED, Math.max(MIN_MOTION_SPEED, factor)) : 1;
  // Without Web Animations there is nothing to stretch; the page keeps normal speed.
  if (typeof document === "undefined" || typeof document.getAnimations !== "function") return;
  if (!installed && requested === 1) return;
  if (!installed) install();
  apply();
}

function apply() {
  const next = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : requested;
  if (next === applied) return;
  const now = performance.now();
  anchorVirtual = virtualAt(now);
  anchorReal = now;
  applied = next;
  for (const animation of document.getAnimations()) stretch(animation);
  if (applied !== 1 && !sweeping) {
    sweeping = true;
    requestAnimationFrame(sweep);
  }
}

// ponytail: one getAnimations() per frame while slowed, so a CSS animation runs its
// first frame at 1×; hook transitionrun/animationstart if that frame ever shows.
function sweep() {
  if (applied === 1) {
    sweeping = false;
    return;
  }
  for (const animation of document.getAnimations()) stretch(animation);
  requestAnimationFrame(sweep);
}

/** Stretches an animation's timing to the current speed, keeping its progress. */
function stretch(animation: Animation) {
  const effect = animation.effect;
  if (!effect || (animation.timeline && !(animation.timeline instanceof DocumentTimeline))) return;
  let record = stretched.get(animation);
  if (!record) {
    if (applied === 1) return;
    const { duration, delay = 0, endDelay = 0 } = effect.getTiming();
    if (typeof duration !== "number") return;
    record = { timing: { duration, delay, endDelay }, scale: 1 };
    stretched.set(animation, record);
  }
  const scale = 1 / applied;
  if (record.scale === scale) return;
  const ratio = scale / record.scale;
  const { duration, delay, endDelay } = record.timing;
  const current = animation.currentTime;
  effect.updateTiming({ duration: duration * scale, delay: delay * scale, endDelay: endDelay * scale });
  if (typeof current === "number") animation.currentTime = current * ratio;
  record.scale = scale;
}

function install() {
  installed = true;
  anchorReal = anchorVirtual = performance.now();

  // Motion's frame loop reads its clock from frameData.timestamp under manual timing.
  // Outside a frame it reads the scaled clock live; inside one it keeps the frame's value.
  let timestamp = frameData.timestamp;
  Object.defineProperty(frameData, "timestamp", {
    configurable: true,
    get: () => (frameData.isProcessing ? timestamp : virtualAt(performance.now())),
    set: (value: number) => {
      frameData.delta = Math.min(Math.max(value - timestamp, 0), 40);
      timestamp = value;
    },
  });
  MotionGlobalConfig.useManualTiming = true;

  // Motion starts its Web Animations at a time from its own clock; map it to the document's.
  const native = NativeAnimation.prototype as unknown as { manualStartTime: number | null; animation: Animation };
  Object.defineProperty(native, "startTime", {
    configurable: true,
    get(this: typeof native) {
      const real = this.animation.startTime;
      return this.manualStartTime ?? (typeof real === "number" ? virtualAt(real) : Number(real));
    },
    set(this: typeof native, value: number) {
      // Stretch first: Motion dates the start back to when it made the animation, and
      // time that passed before the stretch would otherwise count at full speed.
      stretch(this.animation);
      this.manualStartTime = value;
      this.animation.startTime = realAt(value);
    },
  });

  // UI SDK's presence reads an animation's remaining time the moment it starts an exit,
  // before the next sweep, to set its fallback timer. Stretch whatever it is handed.
  for (const proto of [Element.prototype, Document.prototype] as const) {
    const original = proto.getAnimations;
    proto.getAnimations = function (this: Element & Document, options?: GetAnimationsOptions) {
      const animations = original.call(this, options);
      for (const animation of animations) stretch(animation);
      return animations;
    } as typeof original;
  }

  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", apply);
}
