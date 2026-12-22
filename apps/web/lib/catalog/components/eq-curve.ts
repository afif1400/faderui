import { defineCatalogItem } from "@/lib/catalog/types";

export const eqCurveMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "eq-curve",
    name: "EQ Curve",
    description:
      "A parametric equalizer drawn as its frequency response: drag bands across a log frequency scale and up and down in gain, change their width by wheel, pinch or Alt-drag, pick bell, shelf or cut types, bypass any band, and see the real combined curve over a live spectrum.",
    file: "components/ui/eq-curve.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["eq", "equalizer", "parametric eq", "frequency response", "biquad", "filter", "audio filter", "spectrum analyzer", "mixing"],
  },
  summary: "A parametric equalizer you shape by dragging bands on its real response curve.",
  seo: {
    title: "EQ Curve",
    description:
      "Animated React parametric EQ: draggable bands, five band types, Q by wheel or pinch, bypass, a true biquad response curve, live spectrum, and agent actions.",
  },
  about: {
    overview:
      "EQ Curve is the equalizer view from a mixing desk. Each numbered band sits on the plot at its frequency and gain; drag it sideways on a log scale and up and down in decibels, and the curve redraws from the same biquad filters an audio engine would run, so what you see is what the sound gets. Width, called Q, changes with the scroll wheel on a focused band, a trackpad pinch, Alt-drag, or a second finger on a touch screen. Each band can be a bell, a low or high shelf, or a low or high cut, and can be bypassed without losing its settings. The selected band's own share is shaded under the curve. Pass an AnalyserNode and its live spectrum is drawn behind. The exported eqBiquad gives each band's coefficients for your own filters.",
    useWhen: [
      "Audio and music apps, podcast editors and streaming tools, where people shape a sound by ear and by eye.",
      "Anywhere a frequency response is set by hand, such as a speaker tuning screen or a hearing profile.",
    ],
    accessibility:
      "Each band is a slider whose value is its frequency, with a spoken value that reads its type, frequency in hertz, gain in decibels and Q, and whether it is bypassed. Left and Right change the frequency, Up and Down the gain, Page Up and Page Down the Q, with Shift for larger steps and Alt for finer ones; Home and End go to the frequency ends and Delete returns the gain to 0 dB. A row of numbered band buttons below the plot selects any band, even one hidden under another, and moves focus to it, and the type buttons and the bypass toggle act on the selected band. Under reduced motion a held band does not grow, and it still follows the pointer.",
    faq: [
      {
        question: "Does the curve match what Web Audio's BiquadFilterNode does?",
        answer:
          "For bells it does. Web Audio's shelves ignore Q and its cut filters take Q in decibels, so to hear exactly what is drawn, build each band from eqBiquad with an IIRFilterNode, as the demo does, or map Q yourself. eqResponse gives the curve at any frequencies.",
      },
      {
        question: "What can an agent do with it?",
        answer:
          "Its entry lists every band with its id, type, frequency in hertz, gain in decibels, Q and bypass. It can change any of those on one band, named by id, label or number. A value out of range, a gain on a cut filter, a disabled equalizer, and a change the app cancels are refused with a reason.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "a parametric equalizer with bands you drag on a frequency curve",
      install: ["eq-curve"],
      avoid: "Use a row of `channel-fader`s or `slider`s for a graphic EQ with fixed bands.",
    },
  ],
});
