import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { componentPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";
import { findCategory } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { InstallLine } from "./install-line";
import { SECTION_GAP, SectionHeading, WRAP } from "./section-heading";

/** Components to start from, each a page to copy one from. */
const PICKS = [
  ["components", "button"],
  ["components", "dialog"],
  ["components", "select"],
  ["components", "tabs"],
  ["components", "switch"],
  ["components", "toast"],
].flatMap(([category, slug]) => {
  const component = findCategory(category)?.components.find((c) => c.slug === slug);
  return component ? [{ category, slug, name: component.name }] : [];
});

/** Example files `shadcn add @faderui/button` writes into a project. */
const EXAMPLE_FILES = [
  { dir: "components/ui/", file: "button.tsx" },
  { dir: "lib/", file: "ease.ts" },
  { dir: "lib/", file: "utils.ts" },
];

function Step({ n, title, body, children }: { n: number; title: string; body: ReactNode; children: ReactNode }) {
  return (
    <li className="min-w-0 border-border p-5 not-last:border-b sm:p-[26px] md:not-last:border-r md:not-last:border-b-0">
      <span
        aria-hidden="true"
        className="grid size-[30px] place-items-center rounded-[10px] border border-border-strong bg-surface-2 font-display text-sm font-bold text-foreground"
      >
        {n}
      </span>
      <h3 className="mt-[18px] mb-1.5 font-sans text-lg font-semibold text-foreground">{title}</h3>
      <p className="text-[15px] text-muted-foreground">{body}</p>
      <div className="mt-4">{children}</div>
    </li>
  );
}

/** "Take one home": pick a component, run its command, own the file. A real sequence, so it is numbered. */
export function TakeHome() {
  const t = useTranslations("Landing.takeHome");
  return (
    <section aria-labelledby="take-home-heading" className={cn(WRAP, SECTION_GAP)}>
      <SectionHeading id="take-home-heading" title={t("title")}>
        {t("body")}
      </SectionHeading>
      <ol className="grid overflow-hidden rounded-[22px] border border-border bg-card md:grid-cols-3">
        <Step n={1} title={t("pick.title")} body={t("pick.body")}>
          <ul className="flex flex-wrap gap-1.5">
            {PICKS.map((pick) => (
              <li key={pick.slug}>
                <Link
                  href={componentPath(pick.category, pick.slug)}
                  className="inline-flex h-8 items-center rounded-[9px] border border-border bg-background px-[11px] text-[13px] text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {pick.name}
                </Link>
              </li>
            ))}
          </ul>
        </Step>
        <Step n={2} title={t("run.title")} body={t("run.body")}>
          <InstallLine slug="button" className="h-11 text-[12.5px]" />
        </Step>
        <Step n={3} title={t("own.title")} body={t("own.body")}>
          <div className="rounded-xl border border-border bg-background px-3.5 py-3 font-mono text-[12.5px] leading-[1.8] text-ink-3">
            {EXAMPLE_FILES.map(({ dir, file }) => (
              <p key={dir + file}>
                {dir}
                <span className="text-foreground">{file}</span> <span className="text-success">{t("own.added")}</span>
              </p>
            ))}
          </div>
        </Step>
      </ol>
    </section>
  );
}
