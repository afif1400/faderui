import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Soft downward hush for dismissing toasts, clearing alerts, and cancelling sheets. */
export const dismissSound = createSound("fader-dismiss", 0.36, (synth) => {
  playNoiseBurst(synth, {
    frequency: 1200,
    filterType: "lowpass",
    q: 0.9,
    decay: 0.038,
    gain: 0.24,
  });
  playTone(synth, {
    type: "sine",
    frequency: 460,
    endFrequency: 215,
    attack: 0.003,
    decay: 0.06,
    gain: 0.36,
  });
});
