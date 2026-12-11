import { useTranslations } from "use-intl";
import { DOC_FOCUS, DocSection } from "@/components/app/docs/doc-layout";
import type { AgentGuide } from "@/lib/agent-guides";
import { componentPath } from "@/lib/component-paths";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function lowercaseFirst(value: string) {
  return value.charAt(0).toLowerCase() + value.slice(1);
}

/** How the parts fit together and how it behaves, for the agents components. */
export function ComponentGuide({ guide }: { guide: AgentGuide }) {
  const t = useTranslations("Docs.component");
  return (
    <>
      <DocSection
        id="composition"
        title={t("composition")}
        intro={<p className="leading-7">{guide.composition.description}</p>}
      >
        <pre className="w-full overflow-x-auto rounded-2xl border border-border bg-card p-5 font-mono text-[13px] leading-6 text-foreground">
          <code>{guide.composition.tree}</code>
        </pre>
        {guide.connections.length ? (
          <p className="mt-5 max-w-[40em] leading-7 text-muted-foreground">
            <span className="font-medium text-foreground">{t("note")}</span>{" "}
            {guide.connections.map((connection, index) => (
              <span key={connection.slug}>
                {index > 0 ? " " : null}
                <Link
                  href={componentPath("components", connection.slug)}
                  className={cn(
                    "rounded-md bg-surface-2 px-1 py-0.5 font-mono text-[0.9em] text-foreground underline decoration-border-strong underline-offset-2 hover:decoration-foreground",
                    DOC_FOCUS,
                  )}
                >
                  {connection.name}
                </Link>{" "}
                {lowercaseFirst(connection.description)}
              </span>
            ))}
          </p>
        ) : null}
      </DocSection>
      <DocSection
        id="behavior"
        title={t("howItWorks")}
        intro={<p className="leading-7">{guide.introduction}</p>}
      />
    </>
  );
}
