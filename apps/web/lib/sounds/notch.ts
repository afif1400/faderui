import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Ultra-short micro-notch for dense scrubbers, rulers, and fine dial ticks. */
export const notchSound = createSound("fader-notch", 0.32, (synth) => {
  playNoiseBurst(synth, {
    frequency: 5200,
    filterType: "bandpass",
    q: 4.2,
    decay: 0.006,
    gain: 0.36,
  });
  playTone(synth, {
    type: "sine",
    frequency: 1640,
    endFrequency: 980,
    attack: 0.001,
    decay: 0.01,
    gain: 0.22,
  });
});
