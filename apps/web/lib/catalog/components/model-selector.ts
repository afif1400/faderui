import { defineCatalogItem } from "@/lib/catalog/types";

export const modelSelectorMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "model-selector",
    name: "Model Selector",
    description:
      "Pill model picker for AI chat and coding agents: a searchable list grouped by provider with abilities, context size and price hints, an effort control for models that offer one, and a model and effort agents can read and pick.",
    file: "components/ui/model-selector.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["model picker", "llm model selector", "ai model dropdown", "reasoning effort", "chat model switcher"],
  },
  summary: "Searchable model list grouped by provider, with an effort control beside it.",
  seo: {
    title: "Model Selector",
    description:
      "React model picker for AI chat apps: searchable grouped list with abilities, context window and price, an effort level control, and agent-readable state.",
  },
  about: {
    overview:
      "Model Selector is the pill that sits under a prompt box and says which model will answer. It opens a list grouped by provider that you can search by name, provider, description or ability. Each row shows what the model can do, its context window and an optional price hint. When the chosen model offers effort levels, a segmented control slides in beside the pill, and the name in the pill rolls to the new model when it changes.",
    useWhen: [
      "A chat, coding agent or playground that lets people switch models per message or per thread.",
      "Models that trade speed for depth, where the person also picks how hard the model should think.",
    ],
    accessibility:
      "The pill is a select-only combobox named Model, and the list is a listbox with a search field; arrow keys move through the rows while focus stays in the search. Abilities are written as words beside their icons, so nothing depends on the icon alone. Effort is a radio group named Effort, and its rising bars are hidden from screen readers. Under reduced motion the name and the effort control fade instead of moving.",
    faq: [
      {
        question: "What does an agent read and change?",
        answer:
          "Two entries of the component's own: the Model select, with its value and every model as an item, and the Effort control while the model has levels. An agent can list the models with query, pick one by name or id, and set the effort. A disabled model or a disabled selector refuses the step.",
      },
      {
        question: "What happens to the effort when the model changes?",
        answer:
          "If the new model does not offer the current effort, the selector moves to that model's defaultEffort, or the middle level, and calls onEffortChange with it, so a controlled app can keep its own state in step.",
      },
      {
        question: "Can I show real provider logos?",
        answer:
          "Rows show a two-letter mark made from the provider name. Use names and marks you have the right to use.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "an AI model picker with context size, price and reasoning effort",
      install: ["model-selector"],
      avoid: "Avoid `select` when people compare models before they choose.",
    },
  ],
});
