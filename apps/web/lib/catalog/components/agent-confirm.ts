import { defineCatalogItem } from "@/lib/catalog/types";

export const agentConfirmMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "agent-confirm",
    name: "Agent Confirm",
    description:
      "On-page banner that pauses an agent before a step that needs a person, shows what the step does, and lets it run or refuses it with Allow and Deny.",
    file: "components/ui/agent-confirm.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: [
      "agent confirm",
      "human in the loop",
      "agent approval",
      "ai approval banner",
      "data-agent-confirm",
    ],
  },
  summary: "On-page banner that holds an agent's step until a person allows or denies it.",
  seo: {
    title: "Agent Confirm",
    description:
      "React Agent Confirm: an on-page approval banner for AI agents. It pauses a risky step, shows what it does, and continues only after a person allows it.",
  },
  about: {
    overview:
      "createAgentConfirm makes the link between an agent and the page. Its allow goes to createAgent, and AgentConfirm shows each question. A control marked with data-agent-confirm always asks, with the mark's sentence first and the exact step under it. The banner closes by itself when the turn is stopped or nobody answers in time.",
    useWhen: [
      "An agent can press buttons that spend money, send something, or delete data.",
      "A person should approve each step on the page where it happens, not inside a chat message.",
    ],
    accessibility:
      "Each question is announced to screen readers at once. Focus stays where the person is working unless focusOnAsk is set. F6 moves it to the banner and back, also from inside an open dialog. Allow and Deny are real buttons described by the question, Escape inside the banner denies, and reduced motion keeps only the fade.",
    faq: [
      {
        question: "Can the agent press Allow?",
        answer:
          "No. The buttons sit inside data-agent-hidden and refuse a press that comes from the agent. The agent sees a read-only entry with how many steps are waiting and the marked sentence.",
      },
      {
        question: "How do I ask about controls without a mark?",
        answer:
          "Pass when to createAgentConfirm and return true for the steps that should ask. To combine it with rules of your own, call ask(step, context) inside your allow callback and return the promise.",
      },
      {
        question: "What happens if two steps wait at once?",
        answer:
          "They are asked one at a time, oldest first. Presses in the first moments of a question are ignored, so a double click never answers the next one.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "approve an agent's step, human in the loop, confirm before the AI pays, sends or deletes",
      install: ["agent-confirm"],
      avoid: "Avoid `alert-dialog` for an agent's step; it confirms the person's own action and does not answer the agent bridge.",
    },
  ],
});
