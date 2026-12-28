"use client";

import { type AgentComponent, createAgent } from "@ui-sdk/react/agent";
import { elementOf } from "@ui-sdk/react/observe";
import { useInView } from "motion/react";
import { type RefObject, useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { TEXT_LINK } from "@/components/app/docs/text-link";
import { Link } from "@/lib/navigation";

/** A few times a second, so that a value follows a drag. */
const EVERY_MS = 200;
/** More than this and the list says how many are left. */
const MOST = 8;
/** What can be on or off, open or filled in, most telling first. */
const STATES = ["value", "checked", "pressed", "open"];

let bridge: ReturnType<typeof createAgent> | undefined;
/** One bridge for the whole visit, made in the browser: a bridge can't be taken down. It only ever reads. */
function getAgent() {
  bridge ??= createAgent();
  return bridge;
}

const stateOf = (part: AgentComponent) => STATES.find((key) => part[key] !== undefined);

/**
 * What an AI gets when it looks at the stage: each part's name, its value and
 * what it may do. Read live, so it changes as you use the component above.
 */
export function ForAi({ stage }: { stage: RefObject<HTMLElement | null> }) {
  const t = useTranslations("Docs.forAi");
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { margin: "200px 0px" });
  const [parts, setParts] = useState<AgentComponent[] | null>(null);

  useEffect(() => {
    if (!inView) return;
    let last = "";
    const read = () => {
      const now = getAgent()
        .snapshot()
        .filter((part) => !part.offPage && stage.current?.contains(elementOf(part.ref) ?? null));
      const text = JSON.stringify(now);
      if (text === last) return;
      last = text;
      setParts(now);
    };
    read();
    const timer = setInterval(read, EVERY_MS);
    return () => clearInterval(timer);
  }, [inView, stage]);

  return (
    <div ref={box}>
      <p className="max-w-[42em] text-[15px] leading-relaxed text-pretty text-muted-foreground">
        {parts?.length === 0 ? t("nothing") : t("line")}{" "}
        <Link href="/docs/ai-agents" className={TEXT_LINK}>
          {t("how")}
        </Link>
      </p>
      {parts?.length ? (
        <ul className="mt-2 -mb-3">
          {parts.slice(0, MOST).map((part) => {
            const state = stateOf(part);
            return (
              <li
                key={part.ref}
                className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-baseline gap-x-6 gap-y-0.5 border-border py-3 not-first:border-t md:grid-cols-[13rem_minmax(0,12rem)_minmax(0,1fr)]"
              >
                <span className="truncate text-[15px] font-medium">{part.label ?? part.component}</span>
                <span className="truncate font-mono text-[13px] tabular-nums max-md:text-right">
                  {state ? `${state}: ${JSON.stringify(part[state])}` : null}
                </span>
                <span className="font-mono text-[13px] leading-6 text-muted-foreground max-md:col-span-2">
                  {part.actions.join(", ")}
                </span>
              </li>
            );
          })}
          {parts.length > MOST ? (
            <li className="border-t border-border py-3 text-[15px] text-muted-foreground">{t("more", { count: parts.length - MOST })}</li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
