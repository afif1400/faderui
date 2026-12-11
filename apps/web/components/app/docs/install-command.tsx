"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/app/docs/copy-button";
import { TextSwap } from "@/components/app/docs/icon-swap";
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs";
import { INSTALL_SLUGS } from "@/lib/registry";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

// `shadcn@latest`, not a cached older CLI that may not know `@components/`
// targets. npm first: it is what most visitors have.
const PM_COMMANDS = {
  npm: "npx shadcn@latest add",
  pnpm: "pnpm dlx shadcn@latest add",
  yarn: "yarn dlx shadcn@latest add",
  bun: "bunx --bun shadcn@latest add",
} as const;

type PM = keyof typeof PM_COMMANDS;
const PMS = Object.keys(PM_COMMANDS) as PM[];

const CYCLE_MS = 1800;

/**
 * The item's registry URL. It works with no setup; `@faderui/<slug>` needs a
 * `registries` entry in components.json until the shadcn directory lists it.
 */
const itemUrlPrefix = `${SITE_URL}/r/`;

/** The command that adds `slug`, as the install command shows it. */
export function installCommandText(slug: string, pm: PM = "npm") {
  return `${PM_COMMANDS[pm]} ${itemUrlPrefix}${slug}.json`;
}

export function InstallCommand({
  className,
  slug,
  slugs = INSTALL_SLUGS,
}: {
  className?: string;
  slug?: string;
  /** Names to cycle through when no `slug` is given. */
  slugs?: readonly string[];
}) {
  const [pm, setPm] = useState<PM>("npm");
  const [nameIndex, setNameIndex] = useState(0);

  useEffect(() => {
    if (slug || slugs.length === 0) return;
    const id = setInterval(() => {
      setNameIndex((i) => (i + 1) % slugs.length);
    }, CYCLE_MS);
    return () => clearInterval(id);
  }, [slug, slugs]);

  const currentSlug = slug ?? slugs[nameIndex % Math.max(slugs.length, 1)] ?? "button";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[14px] border border-border bg-background text-sm",
        className,
      )}
    >
      <div className="flex items-center gap-2 border-b border-border py-1.5 pr-1.5 pl-2">
        <Tabs value={pm} onValueChange={(next) => next && setPm(next as PM)}>
          <TabsList className="gap-0.5 border-0 bg-transparent p-0">
            {PMS.map((p) => (
              <TabsTab
                key={p}
                value={p}
                className="h-7 rounded-lg px-2.5 text-xs font-medium"
              >
                {p}
              </TabsTab>
            ))}
          </TabsList>
        </Tabs>
        <div className="ml-auto shrink-0">
          <CopyButton text={installCommandText(currentSlug, pm)} />
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-max px-4 py-3.5 font-mono text-[13px] whitespace-nowrap text-muted-foreground">
          <span className="select-none text-ink-3">{"$ "}</span>
          {`${PM_COMMANDS[pm]} ${itemUrlPrefix}`}
          <TextSwap value={currentSlug} className="text-foreground">
            {currentSlug}
          </TextSwap>
          .json
        </div>
      </div>
    </div>
  );
}
