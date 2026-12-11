import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Weighted rotary-knob detent for dials, faders, and snapped stops. */
export const detentSound = createSound("fader-detent", 0.4, (synth) => {
  playNoiseBurst(synth, {
    frequency: 2600,
    filterType: "bandpass",
    q: 2.6,
    decay: 0.01,
    gain: 0.38,
  });
  playTone(synth, {
    type: "triangle",
    frequency: 410,
    endFrequency: 195,
    attack: 0.001,
    decay: 0.022,
    gain: 0.4,
    lowpass: 1600,
  });
});
