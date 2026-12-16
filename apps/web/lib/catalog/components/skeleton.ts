import { defineCatalogItem } from "@/lib/catalog/types";

export const skeletonMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "skeleton",
    name: "Skeleton",
    description:
      "Loading placeholders for lines, blocks and circles, lit by one shared beam of light, with a spring hand-over to the real content and a loading state agents can read.",
    file: "components/ui/skeleton.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: ["skeleton loader", "loading placeholder", "shimmer", "content placeholder", "aria-busy"],
  },
  summary: "Loading placeholders under one beam of light that hand over to content.",
  seo: {
    title: "Skeleton",
    description:
      "Animated React Skeleton loader: line, block and circle placeholders, one shared shimmer, a spring hand-over to real content, aria-busy, and agent-readable state.",
  },
  about: {
    overview:
      "Skeleton wraps the part of the page that is loading. You pass placeholder shapes laid out like the content, and it swaps them for the content when loading ends. Most skeletons run a separate shimmer in every shape; here each shape is a window onto one band of light as wide as the region, so a single leaning beam crosses the whole card and then rests.",
    useWhen: [
      "Cards, profiles, lists, and articles whose layout is known before their data arrives.",
      "Places where a spinner would leave an empty area and the page would jump once content loads.",
    ],
    accessibility:
      "The region is a named group. Its content is aria-busy while loading, the shapes are hidden from screen readers, and a polite status beside the busy part says when loading starts and ends. Under reduced motion the light is gone and the content fades in without moving.",
    faq: [
      {
        question: "How do I match the size of my content?",
        answer:
          "Lay the shapes out with the same flex, gap, and padding classes as the content. A SkeletonLine takes the room of one line of text-xs, text-sm, or text-lg. Stack several lines in a flex column, as the demo does, so each keeps that room and the page does not jump at the hand-over; in a plain block their margins collapse and the stack comes out a few pixels short.",
      },
      {
        question: "What does an agent see?",
        answer:
          "One entry for the region with its label and loading set to true or false. There is nothing to operate, so it lists no actions, and an agent can wait for loading to turn false before it reads the content.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "a loading placeholder in the shape of the content",
      install: ["skeleton"],
      avoid: "Avoid `spinner` when you know the shape of what is loading.",
    },
  ],
});
