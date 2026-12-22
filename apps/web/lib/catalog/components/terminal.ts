import { defineCatalogItem } from "@/lib/catalog/types";

export const terminalMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "terminal",
    name: "Terminal",
    description:
      "Read-only terminal session that types commands at a human pace, prints their output and exit status, copies only the commands, and gives screen readers and agents the whole session at once.",
    file: "components/ui/terminal.tsx",
    badge: "new",
    launchedAt: "2026-12-22",
    keywords: ["terminal", "command line", "shell session", "typing animation", "cli demo"],
  },
  summary: "Read-only command session typed out at a human pace, with output and exit codes.",
  seo: {
    title: "Terminal",
    description:
      "Animated React terminal: commands typed at a human pace, output and exit status, copy for the commands only, replay and skip, and the full text for screen readers.",
  },
  about: {
    overview:
      "Terminal shows a command session as if someone were typing it: a short pause, the command letter by letter with a little unevenness, then its output line by line and its exit status. The whole session is laid out from the start and uncovered as it plays, so the window never grows or rewraps. It never runs anything. The copy button copies only the commands, one per line, and says so when the browser refuses.",
    useWhen: [
      "Install and quick-start steps on a landing page or in docs.",
      "Showing what a command line tool prints, including a failing run.",
    ],
    accessibility:
      "The terminal is a group named by its title. Screen readers get the whole session at once, each command, its output and its exit code in words, and never hear it letter by letter; the animated copy is hidden from them. Copy, replay and skip are labelled buttons, and a copy that works or fails is announced. Under reduced motion the whole session shows at once.",
    faq: [
      {
        question: "Does it run the commands?",
        answer: "No. It only shows the session you pass in. Nothing is sent to a shell.",
      },
      {
        question: "What does an agent read and do?",
        answer:
          "The terminal's own entry holds whether it is idle, playing or done, and every command with its output and exit code, in full even while it is still typing. It can call replay or skip.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-22", updatedAt: "2026-12-22" },
  picker: [
    {
      ask: "an animated terminal that types commands and prints their output",
      install: ["terminal"],
      avoid: "Use `code-block` for code or commands that do not play.",
    },
  ],
});
