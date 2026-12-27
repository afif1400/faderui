import { defineCatalogItem } from "@/lib/catalog/types";

export const agentCursorMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "agent-cursor",
    name: "Agent Cursor",
    description:
      "On-page cursor that shows a person where an AI agent is acting: it glides to each control the agent changes or presses through createAgent(), rings it, and says what happened.",
    file: "components/ui/agent-cursor.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: [
      "agent cursor",
      "ai agent cursor",
      "agent activity overlay",
      "agent presence",
      "createAgent subscribe",
      "createAgent allow",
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
      "Listens to the bridge your app already has with agent.subscribe, keeps the changes whose source is the agent, and finds each changed component with elementOf. A fast turn is played back one control at a time, so no step is lost, and a list that opens and closes around a choice counts as one action. On a slider the arrow holds the handle and moves with it. The overlay sits in the browser's top layer, so it stays above open dialogs. A press changes no value, so it needs one more line: wrap your allow callback with allowWithCursor, give the result to createAgent, and pass the same callback to steps.",
    useWhen: [
      "An assistant operates the page while a person watches, and each change needs to be seen where it happens.",
      "An agent asks before a risky step, and the person should see which control the question is about.",
      "Demos, onboarding and support sessions where an agent walks through real controls.",
    ],
    accessibility:
      "The arrow, ring and tag are hidden from assistive technology and never take the pointer or focus. One polite live region announces each action as text. With reduced motion the cursor does not travel: it fades in at each control.",
    faq: [
      {
        question: "Which agent actions does the cursor show?",
        answer:
          "Every change that reaches agent.subscribe: values, switches, and anything that opens or closes. Pressing a plain button changes no component state, so UI SDK reports nothing for it. With allowWithCursor and steps, the cursor also shows presses and other actions that change no state.",
      },
      {
        question: "How do I add it to the allow callback I already have?",
        answer:
          "Wrap it: const allow = allowWithCursor(confirm.allow), or allowWithCursor(allowFromPolicy(policy, { ask: confirm.ask })). Then createAgent({ allow }) and steps={allow}. Create it once, beside the bridge. The wrapper only watches: your rule gets the step and its signal unchanged, and its answer is returned as it is. With nothing to wrap, a control marked with data-agent-confirm still needs a person and the step fails.",
      },
      {
        question: "What does the cursor show while a step waits for an answer, or is refused?",
        answer:
          "It moves to the control and says what is about to happen, such as Press Buy credits, and stays there until the answer. A value change on a control without a mark is pointed at once it has waited a second. It says Pressed only after the agent's click reached the button. If the step is refused, stopped or times out, the cursor leaves without saying anything was done.",
      },
      {
        question: "Can I change or hide the words in the tag?",
        answer:
          "Yes. Pass describe to write the text for a change, or return null to skip it. Pass labels to translate the default phrases. Values of password, card and private fields are never shown: the tag says the field was filled in, and a button inside data-agent-secret is called a private control.",
      },
      {
        question: "What happens when the changed control is off screen?",
        answer:
          "The cursor waits at the nearest edge of the screen. Set scrollIntoView to bring the control into view first.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-28" },
  picker: [
    {
      ask: "show a person where an AI agent is acting on the live page, agent cursor, agent presence",
      install: ["agent-cursor"],
      avoid: "Avoid `tool-call-card` for this; it lists calls in a chat. Use `agent-status-bar` for the state of the whole turn.",
    },
  ],
});
