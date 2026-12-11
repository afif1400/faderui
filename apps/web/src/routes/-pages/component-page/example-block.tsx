import { useTranslations } from "use-intl";
import { DocSection } from "@/components/app/docs/doc-layout";
import { NewBadge } from "@/components/app/docs/new-badge";
import { PreviewCard } from "@/components/app/docs/preview-card";
import { PropsTable } from "@/components/app/docs/props-table";
import { previews } from "@/components/previews";
import type { SourceBundle } from "@/lib/source-cache";
import { CreditLink } from "./credit-link";
import type { ExampleData } from "./types";

/**
 * One example. The first is the page's stage: its name sits in the stage's
 * toolbar. The others get a section heading above their stage.
 */
export function ExampleBlock({
  data,
  showCredit,
  first,
  pageInstall,
}: {
  data: ExampleData;
  showCredit: boolean;
  first: boolean;
  /** The page's own install, shown under the first example. */
  pageInstall?: { slug: string; manual: SourceBundle | null };
}) {
  const t = useTranslations("Docs.component");
  const { example, usage, bundle, propsDocs } = data;
  const Preview = previews[example.previewKey];
  const install = example.installSlug
    ? { slug: example.installSlug, manual: bundle }
    : first
      ? pageInstall
      : undefined;
  const badge = example.badge === "new" ? <NewBadge launchedAt={example.launchedAt} /> : null;
  const credit = example.credit && showCredit ? <CreditLink credit={example.credit} /> : null;

  const card = (
    <div id={`${example.slug}-preview`} className="scroll-mt-24">
      <PreviewCard
        stageId={`${example.slug}-stage`}
        minHeight={first ? "min-h-[340px]" : "min-h-[260px]"}
        preview={Preview ? <Preview /> : null}
        usage={usage}
        bundle={bundle}
        title={first ? example.name : undefined}
        install={install}
      />
    </div>
  );
  const props = propsDocs.length ? (
    <div id={`${example.slug}-api-reference`} className="mt-8 scroll-mt-24">
      <h3 className="mb-3 font-sans text-[15px] font-semibold text-foreground">{t("props")}</h3>
      <PropsTable docs={propsDocs} idPrefix={`${example.slug}-api-reference`} />
    </div>
  ) : null;

  if (first) {
    return (
      <section id={example.slug} className="mt-8 scroll-mt-24">
        {badge || credit ? <div className="mb-3 flex flex-wrap items-center gap-2">{badge}{credit}</div> : null}
        {card}
        {props}
      </section>
    );
  }
  return (
    <DocSection
      id={example.slug}
      title={example.name}
      intro={badge || credit ? <div className="flex flex-wrap items-center gap-2">{badge}{credit}</div> : null}
    >
      {card}
      {props}
    </DocSection>
  );
}
