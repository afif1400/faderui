import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Crisp ascending increment cue for steppers, counters, and zoom-in actions. */
export const stepUpSound = createSound("fader-step-up", 0.38, (synth) => {
  playNoiseBurst(synth, {
    frequency: 3200,
    filterType: "bandpass",
    q: 2.5,
    decay: 0.008,
    gain: 0.3,
  });
  playTone(synth, {
    type: "sine",
    frequency: 520,
    endFrequency: 760,
    attack: 0.001,
    decay: 0.032,
    gain: 0.42,
  });
});
