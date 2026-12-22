import { defineCatalogItem } from "@/lib/catalog/types";

export const jogWheelMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "jog-wheel",
    name: "Jog Wheel",
    description:
      "An endless wheel for moving a value or a playhead a step at a time: it turns with the finger, keeps spinning when flung and stops when touched, reports relative steps with a tick per detent, and can carry a sprung shuttle ring that sets a speed.",
    file: "components/ui/jog-wheel.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["jog wheel", "jog dial", "shuttle", "jog shuttle", "frame stepper", "endless encoder", "infinite knob", "scrub wheel"],
  },
  summary: "An endless wheel that steps a value, coasts when flung, and shuttles at speed.",
  seo: {
    title: "Jog Wheel",
    description:
      "Animated React jog wheel: endless turning with inertia, a tick per detent that stays clean at speed, a sprung shuttle ring for speed, and agent actions.",
  },
  about: {
    overview:
      "Jog Wheel steps a value with no ends, such as a frame in a video or a line in a log. The platter turns with the finger, with a mark for each detent passing under a fixed index that lights as each step clicks. Fling it and it keeps spinning like a heavy platter until it slows or you touch it. It reports steps, not a place, so your app decides what a step moves, and it can refuse a step at the end of a clip, which the wheel feels as a stop. With a shuttle, the outer ring turns either way to a speed and springs back to stop when you let go. Unlike Knob, which turns between a start and an end, a jog wheel never runs out.",
    useWhen: [
      "Video and audio editors, where people step frame by frame and shuttle through at speed.",
      "Any long list or timeline that is moved through by feel, such as a log, a photo set, or a calendar.",
    ],
    accessibility:
      "The platter is a spinbutton, the role for a value that steps up and down with no required ends, with the position as its value and a spoken value you can format, such as a timecode. Arrow keys step by one, Page Up and Page Down by a large step, and the mouse wheel turns it while it has focus. The shuttle ring is a slider from full reverse to full forward with a spoken speed; arrow keys change the speed, and Escape or leaving the ring stops it, as letting go does. Under reduced motion the platter still follows the finger but does not coast, the ring returns without a spring, and the index light still lights.",
    faq: [
      {
        question: "How do I stop at the start or end of my clip?",
        answer:
          "The wheel has no ends, your content does. Cancel the change in onValueChange when the new value is outside your range, and the wheel holds just short of the next step, so the stop is felt. A spinning wheel stops there too.",
      },
      {
        question: "What can an agent do with it?",
        answer:
          "Its entry holds the position in steps, the shuttle level and its speed, and whether it is disabled. It can step by any whole number of steps, forward or back. A step of 0 or a fraction, a disabled wheel, and a step the app cancels are refused with a reason. The shuttle is a person's control, since it springs back as soon as it is let go.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "a jog or shuttle wheel to step through video frames or fine-tune a value",
      install: ["jog-wheel"],
      avoid: "Use `knob` for a value with a start and an end.",
    },
  ],
});
