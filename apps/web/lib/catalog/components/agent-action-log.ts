import { defineCatalogItem } from "@/lib/catalog/types";

export const agentActionLogMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "agent-action-log",
    name: "Agent Action Log",
    description:
      "Live on-page log of what an agent, a person, and the app changed, and which buttons the agent pressed, with step back and forward, undo for only the agent's changes, and a clear notice for values that could not go back.",
    file: "components/ui/agent-action-log.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: [
      "agent action log",
      "agent activity log",
      "undo agent changes",
      "ai change history",
      "agent audit trail",
    ],
  },
  summary: "Live log of agent and human changes with undo for only what the agent did.",
  seo: {
    title: "Agent Action Log",
    description:
      "React Agent Action Log: a live list of what an AI agent changed on the page, with step back and forward and one button that undoes only the agent.",
  },
  about: {
    overview:
      "Reads UI SDK's createHistory and shows each change to a real control as a sentence: who made it, what it changed, and the new value. The history records values only, so a press needs one more line: wrap your allow callback with allowWithLog, give the result to createAgent, and pass the same callback to useAgentHistory as steps. Step back and Step forward move through the whole history. Undo the agent's changes reverts only the agent and keeps what the person did since. The history helpers are marked experimental in UI SDK, so the version is pinned.",
    useWhen: [
      "An agent operates your app's own controls and the person needs to see and undo what it did.",
      "Settings, editors, and dashboards where a person and an agent change the same fields.",
    ],
    accessibility:
      "Renders a labelled region with an ordered list, newest last, in a scrollable area you can reach with the keyboard. A polite live region reads the agent's newest change and the result of each step or undo. Undone and stepped back rows say so in words, not only by style, and a press carries an icon with the text Cannot be undone. Buttons stay focusable while there is nothing to undo, and reduced motion keeps only the fade.",
    faq: [
      {
        question: "Can the agent use the log?",
        answer:
          "It reads three counts of changes, which leave presses out, and has one action, undoAgentChanges, which reverts its own changes. Step back and Step forward are hidden from it, because they would also move a person's changes without adding a row.",
      },
      {
        question: "Why could a change not be put back?",
        answer:
          "Values are restored through the agent bridge, so your allow callback, disabled state, and change callbacks still apply. A control that left the page, a private field, or a step your permissions refuse stays as it is, and the log names it. If you deny an agent access to a control, undo its changes first.",
      },
      {
        question: "What does it record?",
        answer:
          "Changes to value, checked, and pressed on UI SDK components, from the moment useAgentHistory runs. With allowWithLog it also records the agent's presses and other actions that set no value, but not opening and closing. Pass within to limit it to one part of the page and keys to choose other state. It does not undo network requests or other side effects.",
      },
      {
        question: "How do I add it to the allow callback I already have?",
        answer:
          "Wrap it: const allow = allowWithLog(confirm.allow), or allowWithLog(allowFromPolicy(policy, { ask: confirm.ask })). Then createAgent({ allow }) and useAgentHistory(agent, { steps: allow }). Create it once, beside the bridge. The wrapper only watches: your rule gets the step and its signal unchanged, and its answer is returned as it is. With nothing to wrap, a control marked with data-agent-confirm still needs a person and the step fails.",
      },
      {
        question: "What happens with a press that is refused, or that cannot be undone?",
        answer:
          "A press gets a row only after the agent's click reached the button, so one that was refused, stopped or timed out has none. Nothing can take a press back, so its row says so and stays as it is when you step or undo. What the press changed on other controls is undone like any change. For another action that sets no value the log says the agent asked for it, since UI SDK reports its result only to the code that called act.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "agent activity log, undo what the AI changed, history of agent and human changes",
      install: ["agent-action-log"],
      avoid: "Avoid `timeline` for live page changes; it shows events you pass in and cannot undo them.",
    },
  ],
});
