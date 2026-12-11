import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Hollow wooden rim knock for selection chips, edge bumps, and compact taps. */
export const rimTapSound = createSound("fader-rim-tap", 0.4, (synth) => {
  playNoiseBurst(synth, {
    frequency: 1650,
    filterType: "bandpass",
    q: 5.2,
    decay: 0.018,
    gain: 0.38,
  });
  playTone(synth, {
    type: "sine",
    frequency: 690,
    endFrequency: 490,
    attack: 0.001,
    decay: 0.026,
    gain: 0.44,
  });
});
