import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Lighter upward spring return as a mechanical keycap tops out. */
export const keyReleaseSound = createSound("fader-key-release", 0.34, (synth) => {
  playNoiseBurst(synth, {
    frequency: 3100,
    filterType: "highpass",
    q: 1.4,
    decay: 0.009,
    gain: 0.36,
  });
  playTone(synth, {
    type: "sine",
    frequency: 520,
    endFrequency: 780,
    delay: 0.002,
    attack: 0.001,
    decay: 0.018,
    gain: 0.24,
  });
});
