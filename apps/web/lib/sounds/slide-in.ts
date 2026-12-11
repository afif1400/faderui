import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Smooth brushed glide for drawers, side sheets, and sliding panels. */
export const slideInSound = createSound("fader-slide-in", 0.38, (synth) => {
  playNoiseBurst(synth, {
    frequency: 1350,
    filterType: "bandpass",
    q: 1.3,
    decay: 0.095,
    gain: 0.32,
  });
  playTone(synth, {
    type: "sine",
    frequency: 190,
    endFrequency: 340,
    attack: 0.012,
    decay: 0.085,
    gain: 0.28,
    lowpass: 950,
  });
  playNoiseBurst(synth, {
    frequency: 2200,
    filterType: "bandpass",
    q: 2.2,
    delay: 0.055,
    decay: 0.012,
    gain: 0.16,
  });
});
