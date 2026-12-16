import { ChevronDown } from "lucide-react";
import { useTranslations } from "use-intl";
import { AnchorHeading } from "@/components/app/docs/heading-anchor";
import type { ComponentPropsDoc } from "@/lib/props-extractor";

// Prop, what it does, type. On a phone each row stacks, so nothing scrolls sideways.
const COLUMNS = "sm:grid-cols-[minmax(120px,0.7fr)_minmax(0,1.6fr)_minmax(0,1fr)]";

/** `ChatBubbleProps` → `chat-bubble-props`. */
function kebab(name: string) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

/** One id per table, unique within the page section. */
function tableIds(docs: ComponentPropsDoc[], prefix: string) {
  const seen = new Map<string, number>();
  return docs.map((doc) => {
    const base = `${prefix}-${kebab(doc.displayName)}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count ? `${base}-${count + 1}` : base;
  });
}

// About five lines of the type column: what still reads at a glance.
const LONG_TYPE = 160;

/** The type, cut to a few lines when it is long and opened in full with a press. */
function PropType({ type }: { type: string }) {
  const className = "min-w-0 font-mono text-[12px] wrap-anywhere text-muted-foreground max-sm:order-1";
  if (type.length <= LONG_TYPE) return <code className={className}>{type}</code>;
  return (
    <details className={`group ${className}`}>
      <summary className="flex cursor-pointer list-none items-start gap-1.5 rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <code className="line-clamp-4 min-w-0 flex-1 group-open:line-clamp-none">{type}</code>
        <ChevronDown aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 group-open:rotate-180" />
      </summary>
    </details>
  );
}

export function PropsTable({
  docs,
  idPrefix,
}: {
  docs: ComponentPropsDoc[];
  /** The section id. Gives each table heading a linkable id under it. */
  idPrefix?: string;
}) {
  const t = useTranslations("Docs.propsTable");
  const withProps = docs.filter((doc) => doc.props.length > 0);
  if (!withProps.length) return null;
  const ids = idPrefix ? tableIds(withProps, idPrefix) : [];

  return (
    <div className="flex flex-col gap-8">
      {withProps.map((doc, index) => (
        <div key={doc.displayName}>
          {withProps.length > 1 ? (
            ids[index] ? (
              <AnchorHeading
                as="h3"
                id={ids[index]}
                className="mb-3"
                headingClassName="font-mono text-sm font-medium text-foreground"
              >
                {doc.displayName}
              </AnchorHeading>
            ) : (
              <h3 className="mb-3 font-mono text-sm font-medium text-foreground">
                {doc.displayName}
              </h3>
            )
          ) : null}
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div
              aria-hidden="true"
              className={`hidden gap-4 border-b border-border bg-background px-4 py-3 text-[12.5px] font-medium text-ink-3 sm:grid ${COLUMNS}`}
            >
              <span>{t("prop")}</span>
              <span>{t("description")}</span>
              <span>{t("type")}</span>
            </div>
            <div className="divide-y divide-border">
              {doc.props.map((prop) => (
                <div key={prop.name} className={`grid grid-cols-1 gap-1.5 px-4 py-3.5 sm:gap-4 ${COLUMNS}`}>
                  <code className="min-w-0 font-mono text-[13px] font-medium wrap-anywhere text-foreground">
                    {prop.name}
                    {prop.required ? "" : "?"}
                  </code>
                  <div className="min-w-0 text-[13.5px] leading-relaxed text-muted-foreground max-sm:order-2">
                    {prop.description ? <p>{prop.description}</p> : null}
                    {/* Most descriptions already end with their default. */}
                    {prop.defaultValue && !prop.description?.includes("Default") ? (
                      <p className="mt-1">
                        {t("default")}{" "}
                        <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[12px] wrap-anywhere text-foreground">
                          {prop.defaultValue}
                        </code>
                      </p>
                    ) : null}
                  </div>
                  <PropType type={prop.type} />
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
