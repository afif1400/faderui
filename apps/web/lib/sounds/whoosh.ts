import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Sculpted aerodynamic sweep for route transitions, drawers, and swipe gestures. */
export const whooshSound = createSound("fader-whoosh", 0.4, (synth) => {
  playNoiseBurst(synth, {
    frequency: 950,
    filterType: "bandpass",
    q: 1.1,
    decay: 0.12,
    gain: 0.34,
  });
  playNoiseBurst(synth, {
    frequency: 2100,
    filterType: "bandpass",
    q: 1.6,
    delay: 0.025,
    decay: 0.095,
    gain: 0.28,
  });
  playTone(synth, {
    type: "sine",
    frequency: 180,
    endFrequency: 420,
    attack: 0.016,
    decay: 0.11,
    gain: 0.22,
    lowpass: 800,
  });
});
