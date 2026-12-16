import { defineCatalogItem } from "@/lib/catalog/types";

export const agentPermissionsMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "agent-permissions",
    name: "Agent Permissions",
    description:
      "Panel that lists the controls an agent can use on the page and lets a person set each one to Allow, Ask, or Deny, with one choice for everything else.",
    file: "components/ui/agent-permissions.tsx",
    badge: "new",
    launchedAt: "2026-12-16",
    keywords: [
      "agent permissions",
      "ai agent access control",
      "agent policy",
      "allow ask deny",
      "agent settings panel",
    ],
  },
  summary: "Allow, Ask, or Deny for each control an agent can use on the page.",
  seo: {
    title: "Agent Permissions",
    description:
      "React Agent Permissions: a panel where people set what an AI agent may do. Allow, Ask, or Deny for each control on the page, enforced at every step.",
  },
  about: {
    overview:
      "Lists the page's components from the agent's own snapshot, so the panel and the agent always agree on what is there. The choices are plain data: an object with a default and a rule for each component. allowFromPolicy turns that object into the allow callback for createAgent, which checks every step before it runs. A step that reaches other controls too, like a press inside a dialog, gets the strictest answer among them. Ask goes to a function you pass, such as the one from Agent Confirm.",
    useWhen: [
      "People should decide which parts of your app an agent may change.",
      "Some controls are safe to automate, some need a question first, and some are off limits.",
    ],
    accessibility:
      "Renders a labelled region with a list of segmented controls, each named after the component it governs, so every choice works with Tab and the arrow keys. The list scrolls and stays reachable with the keyboard. Deny says so in words, not only in color, and reduced motion keeps only the fade.",
    faq: [
      {
        question: "Can the agent change its own permissions?",
        answer:
          "No. The controls sit inside data-agent-hidden and refuse a change that comes from an agent. The agent reads which components are allowed, asked about, or denied, and has no actions on the panel.",
      },
      {
        question: "What about controls marked with data-agent-confirm?",
        answer:
          "They never run on the policy alone: Allow still asks a person, and Deny still refuses. If every component behind a row is marked, its Allow choice is turned off. Without an ask function those steps are refused.",
      },
      {
        question: "Does Deny hide a control from the agent?",
        answer:
          "No. Deny refuses every step that uses the control, but the agent can still read its name and value. Put data-agent-hidden on anything the agent should not see.",
      },
      {
        question: "Can an agent get around Deny or Ask through another control?",
        answer:
          "Not with a step. A button pressed through its dialog, alert, toolbar, or tooltip, a checkbox or toggle changed through its group, and a field filled by its trigger menu all keep their own rule, and the strictest one counts. In a closed dialog or menu nobody can tell yet which button a press means, so the strictest choice in the whole policy counts. When that refuses, the error tells the agent to open it first. Then a button that is allowed can be pressed.",
      },
      {
        question: "What does a rule not cover?",
        answer:
          "What your own code does after a step that was allowed. If an allowed button deletes a project in its click handler, or a box above a table ticks its rows in code, only the rule of the button or the box counts. A rule also holds only for a bridge whose allow callback uses the policy, so check important actions on your server too.",
      },
      {
        question: "How are components matched?",
        answer:
          "By kind and name, like select:Region, so a saved policy works after a reload. Two components with the same kind and name share a rule. One whose name changes follows Everything else, so keep that on Ask or Deny when it matters. A dialog often has one name while closed, from its trigger, and another while open, from its title. A choice for the closed name also counts while the dialog is open, and a choice made in the panel while it is open is saved under both.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-16", updatedAt: "2026-12-16" },
  picker: [
    {
      ask: "agent permissions, what the AI may touch, allow ask deny per control",
      install: ["agent-permissions", "agent-confirm"],
      avoid: "Avoid hand-building switches for agent access; they do not enforce anything on the agent bridge.",
    },
  ],
});
