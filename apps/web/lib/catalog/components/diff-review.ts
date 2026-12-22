import { defineCatalogItem } from "@/lib/catalog/types";

export const diffReviewMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "diff-review",
    name: "Diff Review",
    description:
      "Review card for an AI agent's code change: per-file added and removed counts, a unified diff with line numbers and changed words marked, folded unchanged lines, accept or reject per change and for all, and undo.",
    file: "components/ui/diff-review.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["diff viewer", "code review", "accept changes", "agent code change", "unified diff"],
  },
  summary: "Approve or reject an agent's code change, one hunk at a time, with undo.",
  seo: {
    title: "Diff Review",
    description:
      "React diff review for AI coding agents: unified diff with word marks, folded context, accept or reject per hunk or all at once, undo, and no diff dependency.",
  },
  about: {
    overview:
      "Diff Review shows a code change the way a person wants to approve it. Each file has a header with its path, its added and removed line counts and a five-square balance of the two. The diff is unified, with old and new line numbers that stay put while long lines scroll, and the words that changed inside a line are marked. Unchanged stretches fold to one line you can open. Every change has Accept and Reject; a decided change keeps a clear mark and its own Undo, and the toolbar offers Accept all, Reject all and Undo for the last decision. Pass before and after text: the diff is worked out here with no dependency, and a large rewrite is shown whole rather than freezing the page.",
    useWhen: [
      "A coding agent proposes edits and a person approves them before they are written.",
      "Reviewing generated migrations, config changes or refactors one hunk at a time.",
    ],
    accessibility:
      "The review is a group named Review changes, each file is a section named by its path, and each change is a group such as Change 2 of 3 in src/store.ts. Accept, Reject and Undo say which change they act on. Added and removed lines say so in words for screen readers, and counts read as lines added and removed rather than plus and minus signs. Code wider than the card takes focus, so the arrow keys can scroll it. A polite status reads each decision only after it has taken effect, and the summary when every change is decided.",
    faq: [
      {
        question: "Can an agent approve its own change?",
        answer:
          "Not by default. The review's own entry lists every file with its counts and every change with its id, lines and decision, but offers no actions. Pass allowAgentDecisions to let an agent accept, reject, accept all, reject all and undo; if your app holds the decisions and does not take one, the agent is told nothing changed.",
      },
      {
        question: "How are the changes found?",
        answer:
          "Lines are compared with a shortest-edit diff after the shared start and end are set aside, so small edits in a long file are quick. If the middle needs more than 1,200 edits, it is shown as removed and added whole. Changes closer than six lines apart share a hunk, with three lines of context around each.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "review, approve or reject an AI agent's code change, a diff viewer",
      install: ["diff-review"],
      avoid: "Use `code-block` for code with no change to decide on and `diff-slider` to compare two images.",
    },
  ],
});
