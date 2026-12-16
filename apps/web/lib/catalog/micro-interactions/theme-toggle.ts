import { defineCatalogItem } from "@/lib/catalog/types";

export const themeToggleMeta = defineCatalogItem({
  category: "micro-interactions",
  entry: {
    slug: "theme-toggle",
    name: "Theme Toggle",
    description:
      "Light, system and dark switch whose sliding thumb carries one disc from sun to half disc to moon, with an optional reveal that opens the new theme across the page, arrow-key support, controlled and uncontrolled use, and UI SDK agent actions.",
    file: "components/micro/theme-toggle.tsx",
    usageFile: "components/previews/micro-interactions/theme-toggle.usage.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: ["theme toggle", "dark mode switch", "light dark system", "sun moon", "color scheme"],
  },
  summary: "Light, system and dark switch that opens the new theme across the page.",
  seo: {
    title: "Theme Toggle",
    description:
      "Animated React theme toggle for light, system and dark: the thumb turns from sun to moon and the new theme opens across the page, with arrow keys and agent actions.",
  },
  about: {
    overview:
      "Theme Toggle is a three-way switch built on UI SDK's segmented control. Its thumb holds a single disc. As it slides, the sun pulls in its rays, a shadow crosses the disc, and it stops as a half disc for system or a crescent moon for dark. Pass your own applyTheme function and the new theme opens across the page as a circle from the option that was chosen. Your app still decides where to store the choice and how to apply it, and the usage example shows both.",
    useWhen: [
      "Site headers, footers, and settings pages where people pick how the app looks.",
      "Apps that already manage the theme and need a control that does not touch the document itself.",
    ],
    accessibility:
      "Works as a named radio group with the choices Light, System, and Dark and one tab stop; arrow keys move the choice. The drawings are hidden from screen readers. Under reduced motion the thumb, the disc, and the page all change at once. During the half-second reveal the browser holds back clicks on the page; the keyboard keeps working.",
    faq: [
      {
        question: "Does it save the theme or change the page?",
        answer:
          "No. It calls onValueChange with light, system, or dark, and then your applyTheme if you pass one. The usage example saves the choice in localStorage, sets the dark class on the page, and follows the device while the choice is system.",
      },
      {
        question: "How do I get the page-wide reveal?",
        answer:
          "Pass the function that changes the page as applyTheme, and do not also change the page from onValueChange or from an effect on the choice, as that would happen before the reveal starts. With next-themes, pass value={theme} and applyTheme={setTheme}. Leave applyTheme out for a change without the reveal.",
      },
      {
        question: "What happens without View Transitions support, or when an agent changes the theme?",
        answer:
          "Without support the new theme is applied at once, with no error. When an agent sets the choice, the circle opens from the option it picked, or from the nearest edge of the window when the toggle is scrolled out of view.",
      },
      {
        question: "How is it different from Preferences?",
        answer:
          "Preferences stores a choice and puts it on the page, and has nothing to see. Theme Toggle is the control a person or an agent uses. They work well together: pass the preference's value in, and set it from onValueChange.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "a light, dark and system theme switch",
      install: ["theme-toggle"],
      avoid: "Avoid a plain `switch` for theme; it has no system option.",
    },
  ],
});
