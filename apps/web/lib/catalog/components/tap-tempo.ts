import { defineCatalogItem } from "@/lib/catalog/types";

export const tapTempoMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "tap-tempo",
    name: "Tap Tempo",
    description:
      "A tap tempo pad that finds the BPM from your taps: a steady average that ignores a stray tap, a fresh count after a pause, a beat light in time, a typed tempo, half and double, and limits.",
    file: "components/ui/tap-tempo.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["tap tempo", "bpm", "tempo", "metronome", "beat", "tap button", "beats per minute", "music"],
  },
  summary: "A tap pad that finds the tempo from your taps, with a beat light in time.",
  seo: {
    title: "Tap Tempo",
    description:
      "Animated React tap tempo: BPM from taps with stray-tap rejection, restart after a pause, a beat light, typed tempo, half and double, and agent actions.",
  },
  about: {
    overview:
      "Tap Tempo finds a tempo the way a drum machine does: tap the pad along with the music and the BPM appears from the second tap. It averages the gaps between taps and leaves out any gap far from the middle one, so a stray or missed tap does not pull the number, and a pause starts a new count. A light on the pad pulses on the beat and a row of lights counts the bar from your first tap. The tempo can also be typed, stepped with the arrow keys, halved or doubled, always within its limits. The exported tempoFromTaps does the same maths on any list of tap times.",
    useWhen: [
      "Music and DJ apps, delay and arpeggiator settings, and anywhere a tempo is easier to feel than to type.",
      "Fitness and dance apps that match a pace to a song.",
    ],
    accessibility:
      "The pad is a button: Space and Enter tap on key press, and a held key that repeats does not add taps. A screen reader's own activation taps too. When tapping stops, the tempo it found is announced once. The tempo is a spinbutton field from the lowest to the highest tempo, read in BPM: type a number and press Enter, or step it with the arrow keys, Shift for tens and Alt for tenths. Half and Double say when they cannot go further. Under reduced motion the beat lights still mark the beat by changing brightness, without growing.",
    faq: [
      {
        question: "How does it deal with an uneven tap?",
        answer:
          "It works from the gaps between the newest twelve taps since the last pause. Gaps outside the tempo limits are dropped, then any gap more than a fifth away from the middle gap, and the rest are averaged. One early, late, double or missed tap is left out, and changing tempo comes through as the newer taps take over.",
      },
      {
        question: "What can an agent do with it?",
        answer:
          "Its entry holds the tempo in BPM, the lowest and highest tempo, and whether it is disabled. It can set the tempo to any number within the limits. A number outside them, anything that is not a number, a disabled control, and a change the app cancels are refused with a reason.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "tap along to find the BPM or tempo",
      install: ["tap-tempo"],
      avoid: "Use `number-input` or `scrub-number` when the tempo is only typed.",
    },
  ],
});
