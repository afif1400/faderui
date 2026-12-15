import { defineCatalogItem } from "@/lib/catalog/types";

export const themeToggleMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "theme-toggle",
    name: "Theme Toggle",
    description:
      "Light, system and dark switch whose sliding thumb carries one disc from sun to half disc to moon, with arrow-key support, controlled and uncontrolled use, and UI SDK agent actions.",
    file: "components/micro/theme-toggle.tsx",
    usageFile: "components/previews/micro-interactions/theme-toggle.usage.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: ["theme toggle", "dark mode switch", "light dark system", "sun moon", "color scheme"],
  },
  summary: "Light, system and dark switch with one disc that turns from sun to moon.",
  seo: {
    title: "Theme Toggle",
    description:
      "Animated React theme toggle for light, system and dark: a sliding thumb morphs from sun to moon on a spring, with arrow keys, a change callback, and agent actions.",
  },
  about: {
    overview:
      "Theme Toggle is a three-way switch built on UI SDK's segmented control. Its thumb holds a single disc. As it slides, the sun pulls in its rays, a shadow crosses the disc, and it stops as a half disc for system or a crescent moon for dark. It only reports the choice: your app decides where to store it and how to apply it, and the usage example shows both.",
    useWhen: [
      "Site headers, footers, and settings pages where people pick how the app looks.",
      "Apps that already manage the theme and need a control that does not touch the document itself.",
    ],
    accessibility:
      "Works as a named radio group with the choices Light, System, and Dark and one tab stop; arrow keys move the choice. The drawings are hidden from screen readers. Under reduced motion the thumb and the disc change at once.",
    faq: [
      {
        question: "Does it save the theme or change the page?",
        answer:
          "No. It calls onValueChange with light, system, or dark. The usage example saves the choice in localStorage, sets the dark class on the page, and follows the device while the choice is system.",
      },
      {
        question: "How is it different from Preferences?",
        answer:
          "Preferences stores a choice and puts it on the page, and has nothing to see. Theme Toggle is the control a person or an agent uses. They work well together: pass the preference's value in, and set it from onValueChange.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
});
