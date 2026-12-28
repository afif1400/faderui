// Writes lib/sound-waves.ts: how long each sound is and its shape, for the sounds page.
// Run it after you add or change a sound: bun scripts/sound-waves.ts
// It renders each sound's own code offline, in Chromium (one time: bunx playwright install chromium).
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { findCategory } from "../lib/registry";
import type { SoundWave } from "../lib/sound-waves";

const RATE = 44_100;
const STEPS = 36;
/** Below this share of its loudest point a sound is over. */
const QUIET = 0.02;

const root = join(import.meta.dir, "..");
const slugs = findCategory("sounds")?.components.map((sound) => sound.slug) ?? [];

// The sounds as a browser gets them, each under its slug.
const entry = join(mkdtempSync(join(tmpdir(), "sound-waves-")), "entry.ts");
writeFileSync(
  entry,
  [
    `import { retainAudioContext } from "${root}/lib/audio-context";`,
    ...slugs.map((slug, index) => `import * as s${index} from "${root}/lib/sounds/${slug}";`),
    `const sounds = { ${slugs.map((slug, index) => `"${slug}": s${index}`).join(", ")} };`,
    "Object.assign(window, { retainAudioContext, sounds });",
  ].join("\n"),
);
const built = await Bun.build({ entrypoints: [entry], target: "browser", format: "iife", tsconfig: join(root, "tsconfig.json") });
if (!built.success) throw new AggregateError(built.logs, "The sounds don't build");

const browser = await chromium.launch();
const page = await browser.newPage();
// The shared context, made to render into memory instead of the speakers.
await page.addInitScript((rate) => {
  const Offline = window.OfflineAudioContext;
  const host = window as unknown as { AudioContext: unknown; offline?: OfflineAudioContext };
  host.AudioContext = class extends Offline {
    constructor() {
      super(1, rate, rate);
      host.offline = this;
    }
    resume() {
      return Promise.resolve();
    }
    close() {
      return Promise.resolve();
    }
  };
}, RATE);
await page.goto("about:blank");
await page.addScriptTag({ content: await built.outputs[0].text() });

const waves = await page.evaluate(
  async ({ rate, steps, quiet }) => {
    const host = window as unknown as {
      retainAudioContext: () => () => void;
      sounds: Record<string, Record<string, { play?: () => void }>>;
      offline: OfflineAudioContext;
    };
    const result: Record<string, { ms: number; shape: number[] }> = {};
    for (const [slug, file] of Object.entries(host.sounds)) {
      const sound = Object.values(file).find((value) => value.play);
      const release = host.retainAudioContext();
      sound?.play?.();
      const data = (await host.offline.startRendering()).getChannelData(0).map(Math.abs);
      release();
      const loudest = data.reduce((most, value) => Math.max(most, value), 0);
      const end = data.findLastIndex((value) => value > loudest * quiet);
      const loudestIn = (step: number) =>
        data.subarray((step * end) / steps, ((step + 1) * end) / steps).reduce((most, value) => Math.max(most, value), 0);
      result[slug] = {
        ms: Math.round((end / rate) * 1000),
        shape: Array.from({ length: steps }, (_, step) => Math.round((loudestIn(step) / loudest) * 100)),
      };
    }
    return result;
  },
  { rate: RATE, steps: STEPS, quiet: QUIET },
);
await browser.close();

const silent = slugs.filter((slug) => !waves[slug]?.shape.some(Boolean));
if (silent.length) throw new Error(`No sound from: ${silent.join(", ")}`);

const line = ([slug, wave]: [string, SoundWave]) => `  "${slug}": { ms: ${wave.ms}, shape: [${wave.shape.join(", ")}] },`;
writeFileSync(
  join(root, "lib/sound-waves.ts"),
  `// Written by scripts/sound-waves.ts: run it after you add or change a sound.

/** A sound as it is: how long until it falls quiet, and its loudness on the way, in percent of its loudest point. */
export type SoundWave = { ms: number; shape: number[] };

export const SOUND_WAVES: Record<string, SoundWave> = {
${Object.entries(waves).map(line).join("\n")}
};
`,
);
console.log(`Wrote ${slugs.length} sounds.`);
