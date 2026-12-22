import { defineCatalogItem } from "@/lib/catalog/types";

export const gaugeMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "gauge",
    name: "Gauge",
    description:
      "Half or three-quarter dial for one reading in a known range, with named zones, a needle and arc that glide on transforms, rolling digits, and a value, range and zone agents can read.",
    file: "components/ui/gauge.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["gauge", "dial", "speedometer", "radial meter", "zones"],
  },
  summary: "Dial for one reading with named zones, a gliding needle, and rolling digits.",
  seo: {
    title: "Gauge",
    description:
      "Animated React gauge: half or three-quarter dial, named zones read in words, a spring needle and arc on transforms, and agent-readable value, range and zone.",
  },
  about: {
    overview:
      "Gauge shows where one reading sits between a low and a high end. Zones name stretches of the range, such as Cool, Normal and Hot; the zone that holds the value colours the arc and is named under the number. The needle and the filled arc share one spring and move on rotate alone: the arc is two half rings that turn out from under a clip, so nothing is redrawn as it moves. Meter is the bar version.",
    useWhen: [
      "Device and server dashboards: temperature, load, battery health, signal.",
      "A score with meaning attached to its bands, such as air quality or a credit score.",
    ],
    accessibility:
      "The gauge is a meter named by its label, with its range and a value text that holds the value, the unit and the zone's name, such as 72 °C, Hot. Colour never carries the zone alone. The dial and the visible digits are hidden from screen readers so the value is read once. Under reduced motion the needle and arc jump to each new value.",
    faq: [
      {
        question: "Which zone owns a value on a boundary?",
        answer:
          "The later one in the list. With Normal from 40 to 75 and Hot from 75 to 100, a reading of 75 is Hot.",
      },
      {
        question: "What does an agent read?",
        answer:
          "The gauge's own entry holds its label, value, min, max, unit, the formatted text and the zone's name. It is a reading, so it lists no actions.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "a speedometer style dial for one reading with named zones",
      install: ["gauge"],
      avoid: "Use `meter` for a straight bar and `knob` when people set the value.",
    },
  ],
});
