import { CopyButton } from "@/components/app/docs/copy-button";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

// npx and `shadcn@latest`: what most visitors have, and a CLI that knows
// `@components/` targets. The registry URL works with no components.json
// setup, unlike `@faderui/<slug>` before the shadcn directory lists it.
const COMMAND_PREFIX = "npx shadcn@latest add";
const itemUrlPrefix = `${SITE_URL}/r/`;

/** The shadcn command that adds one component. */
export function installCommand(slug: string) {
  return `${COMMAND_PREFIX} ${itemUrlPrefix}${slug}.json`;
}

/** One install command on a line, with a copy button. Long commands cut off at the end; Copy takes all of it. */
export function InstallLine({ slug, className }: { slug: string; className?: string }) {
  const command = installCommand(slug);
  return (
    <div
      className={cn(
        "flex h-12 min-w-0 items-center gap-2 rounded-xl border border-border bg-background pr-1.5 pl-3.5 font-mono text-xs sm:gap-2.5 sm:pl-4 sm:text-[13px]",
        className,
      )}
    >
      <span aria-hidden="true" className="select-none text-ink-3">
        $
      </span>
      <code className="min-w-0 flex-1 truncate text-muted-foreground">
        {COMMAND_PREFIX} {itemUrlPrefix}
        <span className="text-foreground">{slug}</span>.json
      </code>
      <CopyButton text={command} className="shrink-0 rounded-[9px]" />
    </div>
  );
}
