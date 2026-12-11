import { useTranslations } from "use-intl";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";

// Two questions: what most visitors ask before trying a component.
const FAQ_IDS = ["free", "install"] as const;

const linkClass = "underline underline-offset-4";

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
      command: `npx shadcn@latest add ${SITE_URL}/r/button.json`,
      code,
    }),
  };
  return FAQ_IDS.map((id) => ({
    id,
    title: t(`${id}.question`),
    description: answers[id],
  }));
}
