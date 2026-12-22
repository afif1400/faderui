import { defineCatalogItem } from "@/lib/catalog/types";

export const channelFaderMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "channel-fader",
    name: "Channel Fader",
    description:
      "Vertical mixer strip with a long-throw fader on a console dB scale, a segmented meter with peak hold, mute and solo, and a group that lays strips out as a desk where solo silences the rest.",
    file: "components/ui/channel-fader.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["channel fader", "mixer fader", "volume fader", "audio mixer", "mute solo", "level meter", "mixing desk"],
  },
  summary: "Mixer strip with a dB fader, a peak-hold meter, mute, solo, and a desk group.",
  seo: {
    title: "Channel Fader",
    description:
      "Animated React mixer strip: long-throw fader on a dB taper, peak-hold meter, mute and solo, a desk where solo silences the rest, and agent actions.",
  },
  about: {
    overview:
      "Channel Fader is one strip of a mixing desk. The fader runs on a console taper, so the 20 dB around unity get about half the travel and the quiet end packs down to −∞; it clicks into 0 dB on the way past. The meter beside it uses the same taper, so its 0 dB lines up with the fader's, and the last segments above unity stay outlined until the signal reaches them. Mute and solo latch, and inside a ChannelFaderGroup a solo silences every channel without one, which dims their meters and names.",
    useWhen: [
      "Audio and video editors, streaming tools, and DAW-style apps that mix several sources.",
      "Any set of levels people compare side by side, with a quick way to silence or isolate one.",
    ],
    accessibility:
      "Each strip is a group named by the channel. The cap is a vertical slider whose spoken value says the level in dB, or Silent at the bottom, and adds muted or silenced by solo. Mute and solo are toggle buttons named with the channel, and the meter is a meter that reads the held peak. Arrow keys step, Page Up and Page Down take 6 dB, Home and End go to the ends. Under reduced motion the cap follows the pointer directly and stops gliding.",
    faq: [
      {
        question: "What does the meter take?",
        answer:
          "A linear signal level from 0 to 1, where 1 is 0 dBFS, such as the peak of an AnalyserNode's samples. The strip places it on the fader's taper and holds the peak. Leave it out to hide the meter.",
      },
      {
        question: "What can an agent do?",
        answer:
          "Each strip has its own entry with its level, mute, solo, whether a solo elsewhere silences it, and its range. It can set the level, mute, and solo. A disabled strip, a level outside the range, and a change the app cancels are refused with a reason.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "a mixer channel strip, volume fader in dB, mute and solo",
      install: ["channel-fader"],
      avoid: "Use `slider` for a simple volume control and `audio-meter` for a level with no fader.",
    },
  ],
});
