import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Crisp high-precision micro-switch click for icon buttons and toolbars. */
export const sharpClickSound = createSound("fader-sharp-click", 0.42, (synth) => {
  playNoiseBurst(synth, {
    frequency: 4400,
    filterType: "bandpass",
    q: 3,
    decay: 0.009,
    gain: 0.56,
  });
  playTone(synth, {
    type: "triangle",
    frequency: 1480,
    endFrequency: 420,
    attack: 0.001,
    decay: 0.015,
    gain: 0.36,
    lowpass: 4800,
  });
});
