import { Check } from "lucide-react";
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
    <li className="flex min-w-0 flex-col border-t border-border pt-6">
      <div className="flex items-baseline justify-between gap-4">
        <span
          aria-hidden="true"
          className="font-display text-[2.25rem] leading-none tracking-[-0.03em] text-foreground/28 tabular-nums [font-variation-settings:'wdth'_102,'wght'_540]"
        >
          0{n}
        </span>
      </div>
      <h3 className="mt-4 mb-2 font-sans text-lg font-semibold text-foreground">{title}</h3>
      <p className="text-[14.5px] leading-relaxed text-muted-foreground">{body}</p>
      <div className="mt-auto pt-6">{children}</div>
    </li>
  );
}

/** "Take one home": open architectural 3-step sequence directly on the page canvas. */
export function TakeHome() {
  const t = useTranslations("Landing.takeHome");
  return (
    <section aria-labelledby="take-home-heading" className={cn(WRAP, SECTION_GAP)}>
      <SectionHeading id="take-home-heading" title={t("title")} />
      <ol className="grid gap-8 md:grid-cols-3 md:gap-10">
        <Step n={1} title={t("pick.title")} body={t("pick.body")}>
          <ul className="grid grid-cols-3 gap-2">
            {PICKS.map((pick) => (
              <li key={pick.slug}>
                <Link
                  href={componentPath(pick.category, pick.slug)}
                  className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-border bg-card px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:border-border-strong hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {pick.name}
                </Link>
              </li>
            ))}
          </ul>
        </Step>
        <Step n={2} title={t("run.title")} body={t("run.body")}>
          <div className="flex min-h-[82px] items-center">
            <InstallLine slug="button" className="h-11 w-full rounded-lg bg-card text-[12.5px]" />
          </div>
        </Step>
        <Step n={3} title={t("own.title")} body={t("own.body")}>
          <div className="rounded-lg border border-border bg-card px-3.5 py-2.5 font-mono text-[12px] leading-[1.85] text-ink-3">
            {EXAMPLE_FILES.map(({ dir, file }) => (
              <p key={dir + file} className="flex items-center justify-between gap-2">
                <span className="truncate">
                  {dir}
                  <span className="text-foreground">{file}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-success">
                  <Check aria-hidden="true" className="size-3" strokeWidth={2.75} />
                  {t("own.added")}
                </span>
              </p>
            ))}
          </div>
        </Step>
      </ol>
    </section>
  );
}
