import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Grounded weighted landing cue when releasing a dragged item into a target slot. */
export const dropSound = createSound("fader-drop", 0.44, (synth) => {
  playNoiseBurst(synth, {
    frequency: 1300,
    filterType: "lowpass",
    q: 1.4,
    decay: 0.018,
    gain: 0.36,
  });
  playTone(synth, {
    type: "sine",
    frequency: 320,
    endFrequency: 118,
    attack: 0.002,
    decay: 0.052,
    gain: 0.48,
    lowpass: 900,
  });
  playNoiseBurst(synth, {
    frequency: 2200,
    filterType: "bandpass",
    q: 2.2,
    delay: 0.018,
    decay: 0.009,
    gain: 0.18,
  });
});
