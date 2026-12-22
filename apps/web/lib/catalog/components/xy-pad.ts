import { defineCatalogItem } from "@/lib/catalog/types";

export const xyPadMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "xy-pad",
    name: "XY Pad",
    description:
      "Two-axis control surface with a puck, a crosshair with live value tags, optional grid snap, and an optional spring back to rest, read as one 2D slider with arrow keys for both axes.",
    file: "components/ui/xy-pad.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["xy pad", "2d slider", "two axis control", "touch pad", "joystick", "synth pad", "filter pad"],
  },
  summary: "Two-axis pad with a puck, crosshair, grid snap, and spring back to rest.",
  seo: {
    title: "XY Pad",
    description:
      "Animated React XY pad: drag a puck across two axes, crosshair value tags, optional grid snap and spring back, arrow keys for both axes, and agent actions.",
  },
  about: {
    overview:
      "XY Pad sets two values with one gesture, like a synth's filter cutoff and resonance or a sound's pan and depth. A press jumps the puck under the finger and a drag follows it past the edges. A crosshair runs through the puck, and where it meets the edges a small tag shows each value as it moves. With snapToGrid every value lands on a grid line with a tick, and with springBack the puck glides home to its rest point when you let go, like a joystick.",
    useWhen: [
      "Synth, effect and mixer panels where two parameters are played together.",
      "Picking a point on a plane, such as a stereo position, a focal point, or a mood on two scales.",
    ],
    accessibility:
      "The puck is one slider described as a 2D slider, named by the pad's label, whose spoken value names both axes with their units, plus a description of the keys. Left and Right move the x axis, Up and Down the y axis, Shift takes ten steps, Page Up and Page Down move y by a tenth, and Home and End go to the ends of x. Both values are also shown as text under the pad. Under reduced motion the puck follows the pointer directly and stops gliding.",
    faq: [
      {
        question: "Why one slider and not two?",
        answer:
          "The puck is one point, so it is one focus stop that reads both values at once and moves on both axes with the arrow keys. Each axis can still be set alone by an agent.",
      },
      {
        question: "What can an agent do?",
        answer:
          "Its entry holds the point as { x, y }. It can set both values, set x or y alone, or return the puck to its rest point. Values outside an axis, between steps, on a disabled pad, or canceled by the app are refused with a reason.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "an XY pad or 2D slider that sets two values at once",
      install: ["xy-pad"],
      avoid: "Use `color-picker` for colours and two `slider`s when the values are set apart.",
    },
  ],
});
