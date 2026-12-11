import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Buoyant lift-off cue when grabbing a draggable card, row, or canvas node. */
export const pickUpSound = createSound("fader-pick-up", 0.4, (synth) => {
  playNoiseBurst(synth, {
    frequency: 2600,
    filterType: "bandpass",
    q: 2.5,
    decay: 0.01,
    gain: 0.32,
  });
  playTone(synth, {
    type: "sine",
    frequency: 300,
    endFrequency: 580,
    attack: 0.002,
    decay: 0.046,
    gain: 0.4,
  });
  playTone(synth, {
    type: "sine",
    frequency: 860,
    endFrequency: 1120,
    delay: 0.014,
    attack: 0.002,
    decay: 0.032,
    gain: 0.16,
  });
});
