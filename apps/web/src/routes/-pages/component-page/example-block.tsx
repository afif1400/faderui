import { useTranslations } from "use-intl";
import { CodeTabs } from "@/components/app/docs/code-tabs";
import { Install } from "@/components/app/docs/install";
import { PropsSheet } from "@/components/app/docs/props-sheet";
import { SheetRow } from "@/components/app/docs/sheet-row";
import { Stage } from "@/components/app/docs/stage";
import { previews } from "@/components/previews";
import { CreditLink } from "./credit-link";
import type { ExampleData } from "./types";

/** One example of a page with several: its name, its stage, then its own install, code and props. */
export function ExampleBlock({ data, showCredit }: { data: ExampleData; showCredit: boolean }) {
  const t = useTranslations("Docs.component");
  const { example, usage, bundle, props } = data;
  const Preview = previews[example.previewKey];
  return (
    <section id={example.slug} aria-labelledby={`${example.slug}-title`} className="scroll-mt-20 pt-12">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2 id={`${example.slug}-title`} className="text-[22px] font-semibold tracking-[-0.03em]">
          {example.name}
        </h2>
        {example.credit && showCredit ? <CreditLink credit={example.credit} /> : null}
      </div>
      <Stage className="mt-5">{Preview ? <Preview /> : null}</Stage>
      <div className="mt-8 [&>section:first-child]:border-t-0">
        {example.installSlug ? (
          <SheetRow label={t("install")}>
            <Install slug={example.installSlug} manual={bundle} />
          </SheetRow>
        ) : null}
        <SheetRow label={t("code")}>
          <CodeTabs usage={usage} bundle={bundle} />
        </SheetRow>
        <PropsSheet id={`${example.slug}-api-reference`} view={props} />
      </div>
    </section>
  );
}
