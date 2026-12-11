import { defineCatalogItem } from "@/lib/catalog/types";

export const colorPickerMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "color-picker",
    name: "Color Picker",
    description:
      "Color picker isolating UI SDK's color primitive with 2D color area, hue/alpha sliders, swatches, CSS and channel inputs, popover trigger, and opt-in sound.",
    file: "components/ui/color-picker.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["color picker", "color swatch", "hue slider", "oklch picker", "ui sdk color picker"],
  },
  summary: "2D color area, hue/alpha sliders, swatches, channel inputs, and popover.",
  seo: {
    title: "Color Picker",
    description:
      "Accessible React Color Picker built on @ui-sdk/react with 2D color area, hue and alpha sliders, presets, channel inputs, and popover composition.",
  },
  about: {
    overview:
      "Isolates UI SDK's experimental color-picker primitive behind stable Fader UI prop types. Includes a 2D area with optional OKLCH canvas rendering, hue and alpha sliders over adaptive checkerboards, swatch presets, CSS and channel inputs, and popover trigger composition.",
    useWhen: [
      "Theme editors, brand token pickers, or design tools that need direct 2D area dragging, hue/alpha sliders, and preset swatches.",
      "Compact swatch triggers that open a floating color panel using Fader UI's Popover motion.",
    ],
    accessibility:
      "Combines WAI-ARIA sliders for the 2D area and channels, a single-tab-stop listbox for swatch presets with Arrow navigation, localized labels via useMessages, and Escape dismissal when composed in ColorPickerPopover.",
    faq: [
      {
        question: "Can ColorPicker edit OKLCH colors?",
        answer:
          "Yes. Pass space='oklch' on ColorPicker and render ColorPickerAreaCanvas inside ColorPickerArea to paint accurate gamut boundaries pixel by pixel.",
      },
      {
        question: "How do I open ColorPicker inside a popover from a swatch?",
        answer:
          "Wrap ColorPickerTrigger and ColorPickerContent inside ColorPickerPopover within a ColorPicker root; both the trigger swatch and panel stay synced to the same color.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A color picker with 2D color area, hue/alpha sliders, and swatches",
      install: ["color-picker"],
      avoid: "Use `slider` for generic numeric ranges.",
    },
  ],
});
