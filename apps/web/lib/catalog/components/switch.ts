import { defineCatalogItem } from "@/lib/catalog/types";

export const switchMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "switch",
    name: "Switch",
    description: "Animated binary toggle switch built on UI SDK with spring thumb glide, subtle press stretch, and optional magnetic snap sound.",
    file: "components/ui/switch.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["toggle switch", "boolean switch", "settings toggle", "ui sdk switch"],
  },
  summary: "Binary switch with spring thumb glide and optional magnetic snap.",
  seo: {
    title: "Switch",
    description: "Animated React Switch built on @ui-sdk/react with spring thumb physics, reduced-motion safety, and optional Web Audio snap.",
  },
  about: {
    overview: "Wraps @ui-sdk/react/switch with Fader UI's press spring and subtle thumb stretch on active press. Pairs cleanly with Field layout='card' or standalone Label.",
    useWhen: [
      "Instant on/off preferences such as notification toggles, feature flags, or sound controls.",
      "Settings rows where state takes effect immediately without a separate submit step.",
    ],
    accessibility: "Exposes role='switch' and aria-checked, toggles with Space (Enter submits its form instead), works with FieldLabel and Label, and removes thumb stretch and glide transitions under reduced motion.",
    faq: [
      {
        question: "Can I add sound feedback when a switch toggles?",
        answer: "Yes. Pass sound to play the synthesized snap preset at slightly higher pitch when turning on and lower pitch when turning off.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "An on/off toggle switch for settings",
      install: ["switch"],
      avoid: "Use `like-button` for social favorites or `button` for one-shot actions.",
    },
  ],
});
