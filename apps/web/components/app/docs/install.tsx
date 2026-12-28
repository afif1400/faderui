"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { useTranslations } from "use-intl";
import { CopyButton } from "@/components/app/docs/copy-button";
import { ManualInstall } from "@/components/app/docs/manual-install";
import { WORD, WORDS } from "@/components/app/docs/sheet-row";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { installCommandParts, PACKAGE_MANAGERS, type PackageManager } from "@/lib/install-command";
import { packageManager, usePackageManager } from "@/lib/package-manager";
import type { SourceBundle } from "@/lib/source-cache";
import { cn } from "@/lib/utils";

/** The command that adds an item, for the package manager you use, and its files to copy by hand instead. */
export function Install({ slug, manual }: { slug: string; manual: SourceBundle | null }) {
  const t = useTranslations("Docs.install");
  const manager = usePackageManager();
  const [byHand, setByHand] = useState(false);
  const files = useId();
  const { start, name } = installCommandParts(slug, manager);
  return (
    <>
      <div className="-my-1.5 flex items-center gap-3">
        <code className="min-w-0 flex-1 font-mono text-[14px] leading-6 wrap-anywhere text-muted-foreground">
          {start}
          <wbr />
          <span className="text-foreground">{name}</span>
        </code>
        <CopyButton text={start + name} ariaLabel={t("copyCommand")} />
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-8">
        <SegmentedControl<PackageManager>
          showIndicator={false}
          aria-label={t("manager")}
          value={manager}
          onValueChange={(next) => next && packageManager.set(next)}
          className={WORDS}
        >
          {PACKAGE_MANAGERS.map((option) => (
            <SegmentedControlItem key={option} value={option} className={WORD}>
              {option}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        {manual ? (
          <button
            type="button"
            aria-expanded={byHand}
            aria-controls={byHand ? files : undefined}
            onClick={() => setByHand(!byHand)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm text-[14px] font-medium text-ink-3 transition-colors hover:text-foreground aria-expanded:text-foreground pointer-coarse:h-10"
          >
            {t("byHand")}
            <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform duration-200", byHand && "rotate-180")} />
          </button>
        ) : null}
      </div>
      {manual && byHand ? (
        <div id={files} className="mt-6">
          <ManualInstall bundle={manual} />
        </div>
      ) : null}
    </>
  );
}
