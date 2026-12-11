import { createSound, playTone } from "@/lib/sounds/engine";

/** Understated low double-pulse cue for validation errors and blocked actions. */
export const errorSound = createSound("fader-error", 0.4, (synth) => {
  playTone(synth, {
    type: "triangle",
    frequency: 235,
    endFrequency: 175,
    attack: 0.003,
    decay: 0.055,
    gain: 0.44,
    lowpass: 900,
  });
  playTone(synth, {
    type: "triangle",
    frequency: 180,
    endFrequency: 132,
    delay: 0.068,
    attack: 0.003,
    decay: 0.085,
    gain: 0.42,
    lowpass: 780,
  });
});
