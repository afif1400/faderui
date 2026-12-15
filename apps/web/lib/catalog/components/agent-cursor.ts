import { defineCatalogItem } from "@/lib/catalog/types";

export const agentCursorMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "agent-cursor",
    name: "Agent Cursor",
    description:
      "On-page cursor that shows a person where an AI agent is acting: it glides to each control the agent changes through createAgent(), rings it, and says what happened.",
    file: "components/ui/agent-cursor.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: [
      "agent cursor",
      "ai agent cursor",
      "agent activity overlay",
      "agent presence",
      "createAgent subscribe",
    ],
  },
  summary: "Cursor that glides to each control an AI agent changes and names the action.",
  seo: {
    title: "Agent Cursor",
    description:
      "React cursor overlay that shows what an AI agent is doing on the live page. It follows UI SDK agent changes, rings each control, and announces every action.",
  },
  about: {
    overview:
      "Listens to the bridge your app already has with agent.subscribe, keeps the changes whose source is the agent, and finds each changed component with elementOf. A fast turn is played back one control at a time, so no step is lost, and a list that opens and closes around a choice counts as one action. The overlay sits in the browser's top layer, so it stays above open dialogs.",
    useWhen: [
      "An assistant operates the page while a person watches, and each change needs to be seen where it happens.",
      "Demos, onboarding and support sessions where an agent walks through real controls.",
    ],
    accessibility:
      "The arrow, ring and tag are hidden from assistive technology and never take the pointer or focus. One polite live region announces each action as text. With reduced motion the cursor does not travel: it fades in at each control.",
    faq: [
      {
        question: "Which agent actions does the cursor show?",
        answer:
          "Every change that reaches agent.subscribe: values, switches, and anything that opens or closes. Pressing a plain button changes no component state, so UI SDK reports nothing for the press itself. What the press changes while it runs does show.",
      },
      {
        question: "Can I change or hide the words in the tag?",
        answer:
          "Yes. Pass describe to write the text for a change, or return null to skip it. Pass labels to translate the default phrases. Values of password, card and private fields are never shown: the tag says the field was filled in.",
      },
      {
        question: "What happens when the changed control is off screen?",
        answer:
          "The cursor waits at the nearest edge of the screen. Set scrollIntoView to bring the control into view first.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
});
