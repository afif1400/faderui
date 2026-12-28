"use client";

import { Search } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useTranslations } from "use-intl";
import { BAR_ICON_BUTTON } from "@/components/app/chrome/bar-button";
import { SiteTooltip } from "@/components/app/chrome/site-tooltip";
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

const PAGES = [
  { slug: "home", name: "home", href: "/" },
  { slug: "getting-started", name: "gettingStarted", href: "/docs/getting-started" },
  { slug: "playground", name: "playground", href: "/playground" },
  { slug: "themes", name: "themes", href: "/themes" },
  { slug: "theme", name: "themeSetup", href: "/docs/theme" },
  { slug: "ai-agents", name: "aiAgents", href: "/docs/ai-agents" },
  { slug: "motion-patterns", name: "motionGuide", href: "/docs/motion-patterns" },
  { slug: "changelog", name: "changelog", href: "/changelog" },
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

/** Site search, an icon in the top bar, backed by Fader UI's v1 `Dialog` and `Command`. */
export function SiteSearch() {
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
        label: t(`pages.${page.name}`),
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
      <SiteTooltip
        side="bottom"
        content={
          <>
            {t("search.label")} <kbd className="ml-1 font-sans opacity-70">{isMac ? "⌘K" : "Ctrl K"}</kbd>
          </>
        }
      >
        <button
          type="button"
          aria-label={t("search.label")}
          aria-keyshortcuts="Meta+K Control+K"
          onClick={() => setOpen(true)}
          className={BAR_ICON_BUTTON}
        >
          <Search aria-hidden="true" />
        </button>
      </SiteTooltip>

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
