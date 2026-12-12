"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { getNewBadgeRemainingMs } from "@/lib/component-status";
import { cn } from "@/lib/utils";

export function NewBadge({
  launchedAt,
  className,
}: {
  launchedAt?: string;
  className?: string;
}) {
  const t = useTranslations("Docs");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const remaining = getNewBadgeRemainingMs(launchedAt);
    setVisible(remaining > 0);

    if (remaining <= 0) return;

    const timeout = window.setTimeout(() => setVisible(false), remaining);
    return () => window.clearTimeout(timeout);
  }, [launchedAt]);

  if (!visible) return null;

  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center rounded-md border border-border-strong bg-surface-2 px-1.5 text-[10.5px] leading-none font-medium text-foreground",
        className,
      )}
    >
      {t("newBadge")}
    </span>
  );
}
