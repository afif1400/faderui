import { defineCatalogItem } from "@/lib/catalog/types";

export const agentStatusBarMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "agent-status-bar",
    name: "Agent Status Bar",
    description:
      "Pill-shaped bar that tells a person what an AI agent is doing now and lets them stop it, with ready, working, waiting, stopped and done states and an optional running time.",
    file: "components/ui/agent-status-bar.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: [
      "agent status bar",
      "stop agent button",
      "ai agent status",
      "human in the loop",
      "abort agent turn",
    ],
  },
  summary: "Live agent status in one pill, with a Stop button that ends the turn.",
  seo: {
    title: "Agent Status Bar",
    description:
      "React status bar for AI agents: shows what the agent is doing, when it waits for a person, and how long it has run, with a Stop button that aborts the turn.",
  },
  about: {
    overview:
      "Shows one turn of an agent from start to end. While it works, the bar says what it is doing and three small faders ride up and down; when it needs an answer the bar warms up and can hold your Approve button; then it settles on done or stopped. Your app owns the status, and Stop calls onStop.",
    useWhen: [
      "An agent operates the live page and the person needs to see it work and be able to end it at any moment.",
      "Some steps wait for a person's answer, and that wait must not look like work.",
    ],
    accessibility:
      "A labelled group with one polite live region that reads each status and activity. The faders and icons are hidden from assistive technology. Stop is a native button, and when it leaves while focused, the bar takes the focus so a keyboard user keeps their place. With reduced motion the faders rest and text changes by opacity only.",
    faq: [
      {
        question: "How do I connect Stop to the agent?",
        answer:
          "Make one AbortController for each turn, pass its signal to agent.act(steps, { signal }), and abort it in onStop. The step that is waiting on allow fails as cancelled and the steps after it do not run. Steps already done stay done. If a chat drives the turn, stop the chat in the same callback.",
      },
      {
        question: "Can an agent press Stop?",
        answer:
          "Yes, through the stop action, and it is refused with a clear reason when nothing is running. Calls on one bridge run in order, so a supervising agent needs a bridge of its own to stop a turn that is still in progress.",
      },
      {
        question: "Should I use it together with Agent Cursor?",
        answer:
          "Yes. The cursor shows where the agent acts and the bar shows the state of the whole turn. Set announceActivity to false on the bar so a screen reader hears each action once.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "show what an AI agent is doing now, with a Stop button",
      install: ["agent-status-bar"],
      avoid: "Avoid `save-indicator` for agent state; it is for autosave. Use `agent-cursor` to point at the control being changed.",
    },
  ],
});
