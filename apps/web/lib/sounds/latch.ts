import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Two-stage mechanical click-clack seating for locks, pins, and docked panels. */
export const latchSound = createSound("fader-latch", 0.42, (synth) => {
  playNoiseBurst(synth, {
    frequency: 2700,
    filterType: "bandpass",
    q: 2.4,
    decay: 0.009,
    gain: 0.36,
  });
  playTone(synth, {
    type: "sine",
    frequency: 460,
    endFrequency: 280,
    attack: 0.001,
    decay: 0.018,
    gain: 0.3,
  });
  playTone(synth, {
    type: "triangle",
    frequency: 290,
    endFrequency: 490,
    delay: 0.026,
    attack: 0.001,
    decay: 0.028,
    gain: 0.38,
    lowpass: 2200,
  });
  playNoiseBurst(synth, {
    frequency: 3400,
    filterType: "highpass",
    q: 1.6,
    delay: 0.028,
    decay: 0.011,
    gain: 0.34,
  });
});
