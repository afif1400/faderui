import { createSound, playTone } from "@/lib/sounds/engine";

/** Calm mid-register two-tone alert cue for caution banners and unsaved prompts. */
export const warningSound = createSound("fader-warning", 0.38, (synth) => {
  playTone(synth, {
    type: "triangle",
    frequency: 587.33,
    endFrequency: 554.37,
    attack: 0.004,
    decay: 0.075,
    gain: 0.38,
    lowpass: 1900,
  });
  playTone(synth, {
    type: "triangle",
    frequency: 493.88,
    endFrequency: 466.16,
    delay: 0.085,
    attack: 0.004,
    decay: 0.095,
    gain: 0.36,
    lowpass: 1650,
  });
});
