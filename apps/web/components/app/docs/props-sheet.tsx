"use client";

import { ChevronDown } from "lucide-react";
import { Fragment } from "react";
import { useTranslations } from "use-intl";
import { SheetRow } from "@/components/app/docs/sheet-row";
import { useOpenLinked } from "@/components/app/use-open-linked";
import type { PropLine, PropSheet, PropsView } from "@/lib/props-view";
import { cn } from "@/lib/utils";

/** About three lines of type: what still reads at a glance. */
const LONG_TYPE = 200;
const SUMMARY = "cursor-pointer list-none rounded-sm [&::-webkit-details-marker]:hidden";

/** `SliderThumb` is `slider-thumb` in an address. */
const kebab = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

/** Text with the code in it set as code. */
function Prose({ text }: { text: string }) {
  return text.split(/(`[^`]+`)/).map((piece, index) =>
    piece.startsWith("`") && piece.length > 2 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one text never change their order.
      <code key={index} className="font-mono text-[0.92em] wrap-anywhere text-foreground">
        {piece.slice(1, -1)}
      </code>
    ) : (
      piece
    ),
  );
}

/** A name in code. A long one breaks between its words, never inside one. */
function Name({ children }: { children: string }) {
  return children.split(/(?=[A-Z])/).map((word, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the words of one name never change their order.
    <Fragment key={index}>
      {index ? <wbr /> : null}
      {word}
    </Fragment>
  ));
}

function Type({ type, fallback }: Pick<PropLine, "type" | "fallback">) {
  const value = fallback === null ? null : <span className="text-foreground"> = {fallback}</span>;
  const look = "mt-1 block font-mono text-[13px] leading-normal wrap-anywhere text-ink-3";
  if (type.length <= LONG_TYPE) {
    return (
      <code className={look}>
        {type}
        {value}
      </code>
    );
  }
  return (
    <details className={cn("group/type", look)}>
      <summary className={cn(SUMMARY, "flex items-start gap-1.5 hover:text-foreground")}>
        <code className="line-clamp-3 min-w-0 flex-1 group-open/type:line-clamp-none">{type}</code>
        <ChevronDown aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 group-open/type:rotate-180" />
      </summary>
      {value}
    </details>
  );
}

function Prop({ prop }: { prop: PropLine }) {
  const t = useTranslations("Docs.props");
  return (
    <li className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-1.5 border-t border-border py-3.5 md:grid-cols-[11rem_minmax(0,1fr)]">
      <span className="font-mono text-[14px] font-medium">
        <Name>{prop.name}</Name>
        {prop.required ? <span className="ml-2 font-sans text-[13px] font-normal text-ink-3">{t("required")}</span> : null}
      </span>
      <span className="min-w-0">
        <span className="block max-w-[42em] text-[15px] leading-normal text-pretty text-muted-foreground">
          <Prose text={prop.text} />
        </span>
        <Type type={prop.type} fallback={prop.fallback} />
      </span>
    </li>
  );
}

function PropList({ sheet, first }: { sheet: PropSheet; first?: boolean }) {
  const t = useTranslations("Docs.props");
  return (
    <ul className={cn(first && "[&>li:first-child]:border-t-0 [&>li:first-child]:pt-0", "[&>li:last-child]:pb-0")}>
      {sheet.props.map((prop) => (
        <Prop key={prop.name} prop={prop} />
      ))}
      {sheet.usual.length ? (
        <li className="border-t border-border pt-3.5 text-[15px] text-muted-foreground">
          <Prose text={t("also", { props: sheet.usual.map((name) => `\`${name}\``).join(", ") })} />
        </li>
      ) : null}
    </ul>
  );
}

function Part({ part, open }: { part: PropSheet; open: boolean }) {
  const t = useTranslations("Docs.props");
  const name = (
    <span className="min-w-0 font-mono text-[14px] font-medium">
      <Name>{part.name}</Name>
    </span>
  );
  if (!part.props.length) {
    return (
      <p className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 py-3">
        {name}
        <span className="font-mono text-[13px] text-ink-3">{part.usual.join(", ")}</span>
      </p>
    );
  }
  return (
    <details open={open} className="group/part">
      <summary className={cn(SUMMARY, "flex items-center gap-3 py-3")}>
        {name}
        <span className="text-[13px] text-ink-3 tabular-nums">{t("count", { count: part.props.length })}</span>
        <ChevronDown
          aria-hidden="true"
          className="ml-auto size-4 shrink-0 text-ink-3 transition-transform duration-200 group-open/part:rotate-180"
        />
      </summary>
      <div className="pb-6">
        <PropList sheet={part} />
      </div>
    </details>
  );
}

/**
 * The component's own props, then its parts and types by name, each folded until
 * someone wants it. A sound has no props of its own: its calls are listed, open.
 */
export function PropsSheet({ id, view: { own, parts } }: { id: string; view: PropsView }) {
  const t = useTranslations("Docs.props");
  useOpenLinked();
  return (
    <>
      {own ? (
        <SheetRow id={id} label={t("label")}>
          <PropList sheet={own} first />
        </SheetRow>
      ) : null}
      {parts.length ? (
        <SheetRow id={own ? `${id}-parts` : id} label={own ? t("parts") : t("calls")}>
          <ul className="-my-3">
            {parts.map((part) => (
              <li key={part.name} id={`${id}-${kebab(part.name)}`} className="scroll-mt-20 border-border not-first:border-t">
                <Part part={part} open={!own} />
              </li>
            ))}
          </ul>
        </SheetRow>
      ) : null}
    </>
  );
}
