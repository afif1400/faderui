import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Crisp descending decrement cue paired with step-up for steppers and counters. */
export const stepDownSound = createSound("fader-step-down", 0.38, (synth) => {
  playNoiseBurst(synth, {
    frequency: 2400,
    filterType: "bandpass",
    q: 2.4,
    decay: 0.008,
    gain: 0.3,
  });
  playTone(synth, {
    type: "sine",
    frequency: 640,
    endFrequency: 420,
    attack: 0.001,
    decay: 0.034,
    gain: 0.42,
  });
});
