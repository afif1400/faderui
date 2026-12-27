"use client";

import { Search } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useTranslations } from "use-intl";
import { BAR_ICON_BUTTON } from "@/components/app/chrome/bar-button";
import { NewBadge } from "@/components/app/docs/new-badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useRouter } from "@/lib/navigation";
import { componentSearchEntries } from "@/lib/site-search";
import { cn } from "@/lib/utils";

const PAGES = [
  { slug: "home", name: "sidebar.home", href: "/" },
  { slug: "getting-started", name: "docsPages.gettingStarted", href: "/docs/getting-started" },
  { slug: "playground", name: "header.playground", href: "/playground" },
  { slug: "themes", name: "header.themes", href: "/themes" },
  { slug: "theme", name: "docsPages.themeSetup", href: "/docs/theme" },
  { slug: "ai-agents", name: "docsPages.aiAgents", href: "/docs/ai-agents" },
  { slug: "motion-patterns", name: "docsPages.motionGuides", href: "/docs/motion-patterns" },
  { slug: "changelog", name: "header.changelog", href: "/changelog" },
] as const;

type SearchEntry = {
  id: string;
  label: string;
  group: string;
  keywords?: string[];
  href: string;
  badge?: "new";
  launchedAt?: string;
};

const noSubscribe = () => () => {};

function useIsMac() {
  return useSyncExternalStore(
    noSubscribe,
    () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    () => true,
  );
}

/** Site search trigger backed by Fader UI's v1 `Dialog` and `Command`. `compact` keeps it an icon at every width. */
export function SiteSearch({ compact = false, className }: { compact?: boolean; className?: string }) {
  const t = useTranslations("Chrome");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const isMac = useIsMac();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const groups = useMemo(() => {
    const entries: SearchEntry[] = [
      ...componentSearchEntries().map((entry) => ({
        id: entry.id,
        label: entry.label,
        group: entry.group,
        keywords: entry.keywords,
        href: entry.href,
        badge: entry.badge === "new" ? ("new" as const) : undefined,
        launchedAt: entry.launchedAt,
      })),
      ...PAGES.map((page) => ({
        id: `page:${page.slug}`,
        label: t(page.name),
        group: t("search.pages"),
        keywords: [page.slug],
        href: page.href,
      })),
    ];

    const byGroup = new Map<string, SearchEntry[]>();
    for (const entry of entries) {
      const list = byGroup.get(entry.group);
      if (list) list.push(entry);
      else byGroup.set(entry.group, [entry]);
    }
    return Array.from(byGroup.entries());
  }, [t]);

  return (
    <>
      <button
        type="button"
        aria-label={t("search.label")}
        onClick={() => setOpen(true)}
        className={cn(
          BAR_ICON_BUTTON,
          !compact &&
            "min-[1400px]:flex min-[1400px]:h-9 min-[1400px]:w-auto min-[1400px]:items-center min-[1400px]:gap-2.5 min-[1400px]:border min-[1400px]:border-border min-[1400px]:bg-card min-[1400px]:pr-2 min-[1400px]:pl-3 min-[1400px]:text-sm min-[1400px]:text-ink-3 min-[1400px]:hover:border-border-strong min-[1400px]:hover:bg-card min-[1400px]:hover:text-muted-foreground",
          className,
        )}
      >
        <Search aria-hidden="true" className={cn("shrink-0", !compact && "min-[1400px]:size-4!")} />
        {compact ? null : (
          <>
            <span className="hidden whitespace-nowrap min-[1400px]:block">{t("search.trigger")}</span>
            <kbd className="hidden h-[22px] shrink-0 items-center gap-0.5 rounded-md border border-b-2 border-border bg-surface-2 px-1.5 font-sans text-[11px] font-medium text-muted-foreground min-[1400px]:inline-flex">
              <span className={isMac ? "text-xs" : undefined}>{isMac ? "⌘" : "Ctrl"}</span>
              <span>K</span>
            </kbd>
          </>
        )}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogBackdrop />
        <DialogContent
          showCloseButton={false}
          className="max-w-[600px] overflow-hidden p-0 shadow-[0_10px_30px_-10px_rgb(0_0_0/0.4),0_40px_80px_-30px_rgb(0_0_0/0.45)]"
        >
          <DialogTitle className="sr-only">{t("search.label")}</DialogTitle>
          <Command
            aria-label={t("search.label")}
            className="border-0 shadow-none"
          >
            <CommandInput placeholder={t("search.placeholder")} autoFocus />
            <CommandList className="max-h-[min(60dvh,24rem)]">
              <CommandEmpty>{t("search.empty")}</CommandEmpty>
              {groups.map(([groupName, list]) => (
                <CommandGroup key={groupName}>
                  <CommandGroupLabel>{groupName}</CommandGroupLabel>
                  {list.map((entry) => (
                    <CommandItem
                      key={entry.id}
                      value={entry.id}
                      label={entry.label}
                      keywords={entry.keywords}
                      onSelect={() => {
                        setOpen(false);
                        router.push(entry.href);
                      }}
                    >
                      <CommandItemText />
                      {entry.badge === "new" ? (
                        <span className="ml-auto">
                          <NewBadge launchedAt={entry.launchedAt} />
                        </span>
                      ) : null}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
