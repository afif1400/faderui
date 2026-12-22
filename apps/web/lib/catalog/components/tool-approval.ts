import { defineCatalogItem } from "@/lib/catalog/types";

export const toolApprovalMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "tool-approval",
    name: "Tool Approval",
    description:
      "A request inside the chat to run a tool: what will run, its arguments as names and values, a risk level in words and bars, and Allow once, Always allow or Deny with an optional reason.",
    file: "components/ui/tool-approval.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["tool approval", "tool call permission", "human in the loop chat", "allow once always allow deny", "mcp tool consent"],
  },
  summary: "A chat turn that asks the person to allow or deny one tool call.",
  seo: {
    title: "Tool Approval",
    description:
      "React Tool Approval for AI chat: show the tool, readable arguments and risk, then Allow once, Always allow or Deny with a reason. Agents read it but never answer.",
  },
  about: {
    overview:
      "Tool Approval sits in the conversation where the agent asks to run a tool. It names the tool, says what running it does, lists its arguments as names and values, and shows the risk in words beside one, two or three bars. Allow once, Always allow and Deny send the answer to the app through onDecide, and Deny can ask for a reason first. The card then folds into one line that says what was decided, with the chosen label gliding into place. Expired and already-answered requests show the same line.",
    useWhen: [
      "An assistant calls tools that write, send, spend or delete, and each call needs a person's yes.",
      "A chat history that should still show which calls were allowed, denied or left to expire.",
    ],
    accessibility:
      "The card is a group named by its question, such as Run run_sql?. The risk is said in words, never by colour alone. Deny moves focus to the reason field, Enter sends it and Escape goes back to Deny. A press in the card's first moments is ignored, and the decision is announced once.",
    faq: [
      {
        question: "How is it different from Agent Confirm?",
        answer:
          "Agent Confirm is a banner for an agent's steps on the page, answered through the agent bridge. Tool Approval is a turn in the conversation, and the answer goes to your app through onDecide.",
      },
      {
        question: "Can the agent approve its own request?",
        answer:
          "No, and no prop changes that. The buttons sit inside data-agent-hidden and ignore a press that comes from an agent. The agent reads the tool, arguments, risk, status and the reason for a denial.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "ask before an AI tool call runs, allow once, always allow or deny in the chat",
      install: ["tool-approval"],
      avoid: "Use `agent-confirm` for an agent's steps on the page itself and `tool-call-card` to show a call and its result.",
    },
  ],
});
