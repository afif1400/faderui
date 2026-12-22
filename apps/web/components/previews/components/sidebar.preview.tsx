"use client";

import { Activity, FileText, FolderKanban, Inbox, Rocket, Settings, SquareCheck } from "lucide-react";
import { useState } from "react";
import { Sidebar, type SidebarItem, type SidebarLinkProps, type SidebarSection } from "@/components/ui/sidebar";

const SECTIONS: SidebarSection[] = [
  {
    id: "you",
    items: [
      { id: "inbox", label: "Inbox", href: "/inbox", icon: <Inbox />, count: 12 },
      { id: "issues", label: "My issues", href: "/issues", icon: <SquareCheck />, count: 3 },
      { id: "activity", label: "Activity", href: "/activity", icon: <Activity /> },
    ],
  },
  {
    id: "workspace",
    title: "Workspace",
    items: [
      {
        id: "projects",
        label: "Projects",
        icon: <FolderKanban />,
        items: [
          { id: "atlas", label: "Atlas", href: "/projects/atlas" },
          { id: "beacon", label: "Beacon", href: "/projects/beacon", count: 4 },
          { id: "comet", label: "Comet", href: "/projects/comet" },
        ],
      },
      { id: "docs", label: "Docs", href: "/docs", icon: <FileText /> },
      { id: "releases", label: "Releases", href: "/releases", icon: <Rocket /> },
      {
        id: "settings",
        label: "Settings",
        icon: <Settings />,
        items: [
          { id: "general", label: "General", href: "/settings/general" },
          { id: "members", label: "Members", href: "/settings/members" },
          { id: "billing", label: "Billing", href: "/settings/billing", disabled: true },
        ],
      },
    ],
  },
];

const ITEMS = new Map<string, SidebarItem>();
for (const section of SECTIONS) {
  for (const item of section.items) {
    ITEMS.set(item.id, item);
    for (const child of item.items ?? []) ITEMS.set(child.id, child);
  }
}
const BY_PATH = new Map([...ITEMS.values()].flatMap((item) => (item.href ? [[item.href, item.id] as const] : [])));

const PAGES: Record<string, string[]> = {
  inbox: ["Ines assigned you ATL-212", "Release 4.2 is ready for review", "Comment on Pricing page copy"],
  issues: ["Fix stale cache on project switch", "Keyboard focus lost after save", "Empty state for archived docs"],
  activity: ["Marco merged #418", "Ana closed ATL-198", "You moved Beacon to In progress"],
};

export function SidebarPreview() {
  // A small stand-in for the app's router: links change the path, and the path decides the active item.
  const [path, setPath] = useState("/inbox");
  const value = BY_PATH.get(path) ?? null;
  const active = value ? ITEMS.get(value) : undefined;

  const RouterLink = ({ item, href, onClick, ...props }: SidebarLinkProps) => (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        setPath(item.href ?? path);
      }}
    />
  );

  return (
    <div className="h-[520px] w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-background">
      <Sidebar
        label="Northwind"
        sections={SECTIONS}
        value={value}
        renderLink={RouterLink}
        header={
          <div className="flex h-10 items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center">
              <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                N
              </span>
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">Northwind</span>
          </div>
        }
        footer={
          <div className="flex h-10 items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center">
              <span className="grid size-7 place-items-center rounded-full bg-surface-3 text-xs font-semibold">ID</span>
            </span>
            <span className="min-w-0 flex-1 truncate text-sm">Ines Duarte</span>
          </div>
        }
      >
        <div className="flex h-full flex-col gap-5 overflow-y-auto p-6">
          <h3 className="text-xl font-semibold tracking-tight">{active?.label ?? "Home"}</h3>
          <ul className="flex flex-col gap-2">
            {(PAGES[value ?? ""] ?? [`${active?.label ?? "This page"} opens here.`, "Pick another item in the sidebar."]).map(
              (line) => (
                <li key={line} className="rounded-2xl border border-border bg-card px-4 py-3 text-sm">
                  {line}
                </li>
              ),
            )}
          </ul>
        </div>
      </Sidebar>
    </div>
  );
}
