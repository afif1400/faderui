import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Crisp unlatching click followed by an open ascending release tone. */
export const unlockSound = createSound("fader-unlock", 0.38, (synth) => {
  playNoiseBurst(synth, {
    frequency: 3300,
    filterType: "bandpass",
    q: 2.6,
    decay: 0.01,
    gain: 0.34,
  });
  playTone(synth, {
    type: "triangle",
    frequency: 420,
    endFrequency: 280,
    attack: 0.001,
    decay: 0.02,
    gain: 0.28,
    lowpass: 1600,
  });
  playTone(synth, {
    type: "sine",
    frequency: 660,
    endFrequency: 880,
    delay: 0.032,
    attack: 0.003,
    decay: 0.075,
    gain: 0.36,
  });
});
