import { defineCatalogItem } from "@/lib/catalog/types";

export const taskPlanMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "task-plan",
    name: "Task Plan",
    description:
      "Live to-do list for an AI agent's plan with pending, in progress, done, failed and skipped steps, nested steps, an overall progress figure, finished steps that fold away, and steps agents can read.",
    file: "components/ui/task-plan.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["agent todo list", "agent plan", "task checklist", "ai agent progress", "step tracker"],
  },
  summary: "An agent's plan as a live checklist with nested steps, progress and folding.",
  seo: {
    title: "Task Plan",
    description:
      "React task plan for AI agents: live step statuses with motion, nested steps, a progress figure, folding of finished steps, and an agent-readable plan.",
  },
  about: {
    overview:
      "Task Plan shows what an agent means to do and how far it has got. Each step has its own mark: an empty circle while it waits, a turning ring while it runs, a check that draws itself in when it is done, a cross when it fails and a dashed circle when it was skipped. New steps slide in where the agent adds them, the rows below glide down to make room, and the bar in the header fills as steps finish. Finished steps can fold behind one line so the work still to come stays in view. Your app owns the steps and passes new ones as the agent reports.",
    useWhen: [
      "A coding or browsing agent that plans its work and updates it as it goes.",
      "Long jobs where a person checks in now and then and wants to see what is left.",
    ],
    accessibility:
      "The plan is a group named by its title, the steps are an ordered list, and nested steps are lists inside their parent. Each step says its status in words after its title, so no state depends on its icon or colour. A polite status reads the latest change, such as Run the tests: Failed. The fold button reports whether the finished steps are shown. Under reduced motion steps fade in and out without moving.",
    faq: [
      {
        question: "What does an agent read and change?",
        answer:
          "The plan's own entry lists every step in reading order with its id, title, status and depth, and the progress as done, failed and total. An agent can fold and unfold the finished steps. It cannot change a step's status unless you pass allowAgentStatus with onStepStatusChange; then its request goes to your handler, and if you do not pass the new status back the agent is told the step did not take.",
      },
      {
        question: "What counts towards progress?",
        answer:
          "Steps without steps of their own. Done and skipped steps count as finished; a failed step does not, and the bar dims while any step has failed.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "an AI agent's plan or to-do list that updates as it works",
      install: ["task-plan"],
      avoid: "Use `stepper` for steps a person clicks through and `tool-call-card` for a single call.",
    },
  ],
});
