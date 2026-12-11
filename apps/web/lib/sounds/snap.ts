import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Magnetic latch snap for switches, checkboxes, and locking toggles. */
export const snapSound = createSound("fader-snap", 0.42, (synth) => {
  playTone(synth, {
    type: "triangle",
    frequency: 230,
    endFrequency: 560,
    attack: 0.002,
    decay: 0.032,
    gain: 0.42,
    lowpass: 2400,
  });
  playNoiseBurst(synth, {
    frequency: 2900,
    filterType: "highpass",
    q: 1.4,
    delay: 0.004,
    decay: 0.012,
    gain: 0.32,
  });
});
