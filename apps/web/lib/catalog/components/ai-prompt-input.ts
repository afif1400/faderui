import { defineCatalogItem } from "@/lib/catalog/types";

export const aiPromptInputMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "ai-prompt-input",
    name: "AI Prompt Input",
    description:
      "Auto-growing AI prompt composer with removable attachment chips, Enter / Cmd+Enter submit, send-to-stop spring morph, opt-in sound, and UI SDK agent actions.",
    file: "components/ui/ai-prompt-input.tsx",
    badge: "new",
    launchedAt: "2026-12-12",
    keywords: [
      "ai prompt input",
      "chat composer",
      "prompt box",
      "llm input",
      "agent prompt input",
    ],
  },
  summary: "Auto-growing AI prompt box with chips, send/stop morph, and agent actions.",
  seo: {
    title: "AI Prompt Input",
    description:
      "Animated React AI Prompt Input built on @ui-sdk/core with auto-growing textarea, attachment chips, send/stop morph, opt-in sound, and agent operability.",
  },
  about: {
    overview:
      "Pairs an auto-growing textarea with removable context chips, a leading toolbar slot, and a spring-morphing Send / Stop action button backed by a UI SDK primitive so humans and AI agents share the same submit, stop, and attachment API.",
    useWhen: [
      "Building an AI chat composer, copilot command box, or prompt bar that supports file/context chips and stream cancellation.",
      "Exposing programmatic setValue, submit, stop, clear, and removeAttachment actions through createAgent().",
    ],
    accessibility:
      "Labels the composer region, textarea, attachment dismissal controls, and dynamic Send/Stop action via useMessages; supports Enter and Cmd/Ctrl+Enter submit with Shift+Enter newlines and respects prefers-reduced-motion.",
    faq: [
      {
        question: "How do I switch the send button into a stop button?",
        answer:
          "Pass status=\"streaming\" and an onStop callback; the button morphs to a stop control and calls onStop on click or agent.act({ action: \"stop\" }).",
      },
      {
        question: "Can users insert newlines without submitting?",
        answer:
          "Yes. Shift+Enter inserts a newline when submitOnEnter is enabled, or set submitOnEnter={false} to require Cmd/Ctrl+Enter.",
      },
    ],
  },
  picker: [
    {
      ask: "AI chat input, prompt composer, message box with attachments",
      install: ["ai-prompt-input"],
      avoid: "Avoid bare `textarea` when you need attachment chips and send/stop morphing.",
    },
  ],
  dates: { publishedAt: "2026-12-12", updatedAt: "2026-12-22" },
});
