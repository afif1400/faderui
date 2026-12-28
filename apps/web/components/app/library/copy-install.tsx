"use client";

import { useTranslations } from "use-intl";
import { CopyButton } from "@/components/app/docs/copy-button";
import { installCommand } from "@/lib/install-command";
import { usePackageManager } from "@/lib/package-manager";
import { cn } from "@/lib/utils";

/** Copies the command that adds an item, for the package manager picked on any component's page. */
export function CopyInstall({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const t = useTranslations("Library.cell");
  const manager = usePackageManager();
  return (
    <CopyButton
      text={installCommand(slug, manager)}
      ariaLabel={t("copyInstall", { name })}
      className={cn("size-8 border-transparent bg-transparent hover:bg-surface-2", className)}
    />
  );
}
