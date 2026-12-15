import { defineCatalogItem } from "@/lib/catalog/types";

export const codeBlockMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "code-block",
    name: "Code Block",
    description:
      "Code with file tabs, copy, line numbers, marked lines that glide from step to step, and a spring fold for long files. Bring any highlighter. Agents can read the code, switch file, copy and unfold.",
    file: "components/ui/code-block.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: ["code block", "code snippet", "shiki", "line highlight", "copy code", "file tabs"],
  },
  summary: "Code with file tabs, copy, marked lines that glide, and a fold for long files.",
  seo: {
    title: "Code Block",
    description:
      "Animated React Code Block with file tabs, copy, line numbers, gliding line marks, a spring fold for long code, Shiki support, and agent actions.",
  },
  about: {
    overview:
      "A UI SDK primitive holds the file on show, the fold and the copy state, so a person and an agent work the same block. Every line has one fixed height, so the block glides between a folded file, an open one and the next tab without measuring anything. Marked lines are one band that slides and stretches when the marks change.",
    useWhen: [
      "Documentation, changelogs and tutorials that show one or several source files.",
      "Step-by-step explanations where the marked lines move as the reader goes on.",
      "Assistants that show code and need to read, copy or unfold it on request.",
    ],
    accessibility:
      "The block is a figure named after its files. Several files use UI SDK Tabs with arrow keys, each code area can take focus so long lines scroll from the keyboard, line numbers stay out of the reading order, the fold button reports aria-expanded, and copying is announced politely. Under reduced motion the marks and the height change at once.",
    faq: [
      {
        question: "How do I highlight the code?",
        answer:
          "The component has no highlighter. Pass highlighted content in each file's highlighted field. With Shiki, call codeToHtml with structure set to inline and render the result in a span; it puts one line break after each line, which is what the line numbers and marks expect.",
      },
      {
        question: "Do long lines wrap?",
        answer:
          "No. They scroll sideways, so each line keeps its one row and the line numbers and marks always match.",
      },
      {
        question: "What does an agent see?",
        answer:
          "The file names, the file on show with its language and line count, the first 1,500 characters of its code, and whether a long file is unfolded. It can call setValue, copy, expand and collapse.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
});
