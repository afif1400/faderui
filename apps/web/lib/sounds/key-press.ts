import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Tactile mechanical keycap downstroke with bottom-out thock and contact click. */
export const keyPressSound = createSound("fader-key-press", 0.44, (synth) => {
  playNoiseBurst(synth, {
    frequency: 2100,
    filterType: "bandpass",
    q: 1.8,
    decay: 0.011,
    gain: 0.48,
  });
  playTone(synth, {
    type: "sine",
    frequency: 280,
    endFrequency: 108,
    attack: 0.001,
    decay: 0.036,
    gain: 0.52,
  });
  playTone(synth, {
    type: "triangle",
    frequency: 820,
    endFrequency: 390,
    delay: 0.006,
    attack: 0.001,
    decay: 0.016,
    gain: 0.18,
    lowpass: 1800,
  });
});
