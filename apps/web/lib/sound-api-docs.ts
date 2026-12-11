import type { ComponentPropsDoc } from "@/lib/props-extractor";

// Sounds are objects, not components, so the props extractor finds nothing
// in them. Their pages list the call options instead; keep these in step with
// lib/sounds/engine.ts and lib/sound.tsx.

const PLAY: ComponentPropsDoc = {
  displayName: "sound.play(options)",
  props: [
    {
      name: "volume",
      type: "number",
      required: false,
      defaultValue: "1",
      description: "Loudness from 0 to 1. The SoundProvider volume scales it again.",
    },
    {
      name: "pitch",
      type: "number",
      required: false,
      defaultValue: "1",
      description: "Pitch multiplier; 1 is the designed pitch.",
    },
  ],
};

const USE_SOUND: ComponentPropsDoc = {
  displayName: "useSound(sound, options)",
  props: [
    {
      name: "enabled",
      type: "boolean",
      required: false,
      defaultValue: "true",
      description: "When false, play is a no-op. Wire a component's sound prop to it.",
    },
    {
      name: "volume",
      type: "number",
      required: false,
      defaultValue: "1",
      description: "0 to 1 for this sound, on top of the provider volume.",
    },
  ],
};

const PROVIDER: ComponentPropsDoc = {
  displayName: "SoundProvider",
  props: [
    {
      name: "enabled",
      type: "boolean",
      required: false,
      defaultValue: "true",
      description: "Set to false to silence all Fader UI sounds inside the provider.",
    },
    {
      name: "volume",
      type: "number",
      required: false,
      defaultValue: "1",
      description: "Master loudness from 0 to 1 for the sounds inside it.",
    },
  ],
};

/** The API reference for a page in the sounds category. */
export function soundApiDocs(_slug: string): ComponentPropsDoc[] {
  return [PLAY, USE_SOUND, PROVIDER];
}
