import { createSound, playNoiseBurst, playTone } from "@/lib/sounds/engine";

/** Clean bell-like ping for incoming messages, badges, and toast arrivals. */
export const notifySound = createSound("fader-notify", 0.35, (synth) => {
  playNoiseBurst(synth, {
    frequency: 4200,
    filterType: "bandpass",
    q: 3,
    decay: 0.008,
    gain: 0.14,
  });
  playTone(synth, {
    type: "sine",
    frequency: 880,
    attack: 0.003,
    decay: 0.14,
    gain: 0.38,
  });
  playTone(synth, {
    type: "sine",
    frequency: 1318.5,
    delay: 0.006,
    attack: 0.003,
    decay: 0.095,
    gain: 0.22,
  });
});
