import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Compact downward pop paired with pop-in for closing popovers and chips. */
export const popOutSound = createSound("fader-pop-out", 0.36, (synth) => {
  playTone(synth, {
    type: "sine",
    frequency: 540,
    endFrequency: 210,
    attack: 0.002,
    decay: 0.042,
    gain: 0.4,
  });
  playNoiseBurst(synth, {
    frequency: 1500,
    filterType: "lowpass",
    q: 1.2,
    decay: 0.014,
    gain: 0.18,
  });
});
