"use client";

import { ChevronRight, File, Folder, House } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Breadcrumb } from "@/components/ui/breadcrumb";

type Tree = { [name: string]: Tree | null };

// `null` is a file.
const DRIVE: Tree = {
  Projects: {
    Atlas: {
      Design: { Motion: { "timing.json": null, "springs.json": null }, Icons: { "folder.svg": null } },
      Research: { "interviews.md": null },
    },
    Beacon: { "readme.md": null },
  },
  Invoices: { "december.pdf": null, "november.pdf": null },
  Photos: { Lisbon: { "harbor.jpg": null, "tram.jpg": null } },
};

const START = ["Projects", "Atlas", "Design", "Motion"];

const openFolder = (path: string[]) => path.reduce<Tree>((folder, name) => folder[name] ?? {}, DRIVE);

export function BreadcrumbPreview() {
  const [path, setPath] = useState(START);

  const items = [
    { label: "Drive", href: "#drive", icon: <House /> },
    ...path.map((label, index) => ({ label, href: `#drive/${path.slice(0, index + 1).join("/")}` })),
  ];

  return (
    <div className="w-full max-w-md">
      <Breadcrumb
        items={items}
        onNavigate={(item, details) => {
          // The folders live in this component, so it moves by itself.
          details.cancel();
          setPath(item.href?.split("/").slice(1) ?? []);
        }}
      />
      <div className="relative mt-3 h-40 overflow-hidden rounded-xl border border-border bg-card p-1.5">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.ul
            key={path.join("/")}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="w-full"
          >
            {Object.entries(openFolder(path)).map(([name, inside]) => (
              <li key={name}>
                {inside ? (
                  <button
                    type="button"
                    onClick={() => setPath([...path, name])}
                    className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  >
                    <Folder aria-hidden="true" className="size-4 text-sky" />
                    {name}
                    <ChevronRight aria-hidden="true" className="ml-auto size-4 text-muted-foreground" />
                  </button>
                ) : (
                  <span className="flex h-9 items-center gap-2.5 px-2.5 text-sm text-muted-foreground">
                    <File aria-hidden="true" className="size-4" />
                    {name}
                  </span>
                )}
              </li>
            ))}
          </motion.ul>
        </AnimatePresence>
      </div>
    </div>
  );
}
