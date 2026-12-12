import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { Link } from "@/lib/navigation";
import { SITE_URL } from "@/lib/site";

// Six engineering questions covering license, ownership, stack compatibility, runtime agents, MCP, and audio/motion.
const FAQ_IDS = ["free", "install", "stack", "agents", "mcp", "audio"] as const;

const linkClass =
  "text-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:decoration-foreground";

const code = (chunks: ReactNode) => (
  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground [overflow-wrap:anywhere] box-decoration-clone">
    {chunks}
  </code>
);

/** The landing FAQ as accordion items. */
export function useFaqItems() {
  const t = useTranslations("Landing.faq");
  const answers: Record<(typeof FAQ_IDS)[number], ReactNode> = {
    free: t.rich("free.answer", {
      link: (chunks) => (
        <a
          className={linkClass}
          href="https://github.com/afif1400/faderui/blob/master/LICENSE"
          target="_blank"
          rel="noreferrer noopener"
        >
          {chunks}
        </a>
      ),
    }),
    install: t.rich("install.answer", {
      command: `npx shadcn@latest add ${SITE_URL}/r/slider.json`,
      code,
    }),
    stack: t.rich("stack.answer", { code }),
    agents: t.rich("agents.answer", {
      code,
      link: (chunks) => (
        <Link className={linkClass} href="/docs/ai-agents">
          {chunks}
        </Link>
      ),
    }),
    mcp: t.rich("mcp.answer", { code }),
    audio: t.rich("audio.answer", {
      code,
      link: (chunks) => (
        <Link className={linkClass} href="/themes">
          {chunks}
        </Link>
      ),
    }),
  };
  return FAQ_IDS.map((id) => ({
    id,
    title: t(`${id}.question`),
    description: answers[id],
  }));
}
