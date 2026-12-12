import { CopyButton } from "@/components/app/docs/copy-button";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

// npx and `shadcn@latest`: what most visitors have, and a CLI that knows
// `@components/` targets. The registry URL works with no components.json
// setup, unlike `@faderui/<slug>` before the shadcn directory lists it.
const COMMAND_PREFIX = "npx shadcn@latest add";
const itemUrlPrefix = `${SITE_URL}/r/`;
const displayHost = SITE_URL.replace(/^https?:\/\//, "");

/** The shadcn command that adds one component. */
export function installCommand(slug: string) {
  return `${COMMAND_PREFIX} ${itemUrlPrefix}${slug}.json`;
}

/** One install command on a line, keeping `/r/<slug>.json` legible even in tight columns while copying the full URL. */
export function InstallLine({ slug, className }: { slug: string; className?: string }) {
  const command = installCommand(slug);
  return (
    <div
      title={command}
      className={cn(
        "@container flex h-12 min-w-0 items-center gap-2 rounded-xl border border-border bg-background pr-1.5 pl-3.5 font-mono text-xs sm:gap-2.5 sm:pl-4 sm:text-[13px]",
        className,
      )}
    >
      <span aria-hidden="true" className="select-none text-ink-3">
        $
      </span>
      <code className="flex min-w-0 flex-1 items-baseline truncate whitespace-nowrap text-muted-foreground">
        <span className="hidden shrink-0 @[20rem]:inline">{COMMAND_PREFIX}&nbsp;</span>
        <span className="shrink-0 @[20rem]:hidden">shadcn add&nbsp;</span>
        <span className="hidden text-ink-3 @[30rem]:inline">{displayHost}</span>
        <span className="hidden text-ink-3 @[20rem]:inline @[30rem]:hidden">…</span>
        <span className="hidden shrink-0 text-ink-3 @[20rem]:inline">/r/</span>
        <span className="min-w-0 truncate font-medium text-foreground">
          {slug}
          <span className="hidden @[20rem]:inline">.json</span>
        </span>
      </code>
      <CopyButton text={command} className="shrink-0 rounded-[9px]" />
    </div>
  );
}
