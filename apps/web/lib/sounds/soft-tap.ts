import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Gentle cushioned tap for secondary buttons, cards, and mobile touch targets. */
export const softTapSound = createSound("fader-soft-tap", 0.36, (synth) => {
  playNoiseBurst(synth, {
    frequency: 1100,
    filterType: "lowpass",
    q: 1,
    decay: 0.014,
    gain: 0.34,
  });
  playTone(synth, {
    type: "sine",
    frequency: 240,
    endFrequency: 115,
    attack: 0.002,
    decay: 0.032,
    gain: 0.42,
    lowpass: 900,
  });
});
