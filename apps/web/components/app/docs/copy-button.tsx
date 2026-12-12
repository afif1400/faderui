"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { IconSwap } from "@/components/app/docs/icon-swap";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CopyButton({
  text,
  className,
  label,
  ariaLabel,
}: {
  /** The text, or a function that loads it (a file not fetched yet). */
  text: string | (() => Promise<string>);
  /** Visible text beside the icon, e.g. "Copy all". Without it the button is icon-only. */
  label?: string;
  /** Optional explicit accessible name to disambiguate multiple copy buttons on one page. */
  ariaLabel?: string;
  className?: string;
}) {
  const t = useTranslations("Docs.copyButton");
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  return (
    <Button
      variant="secondary"
      size={label ? "sm" : "icon"}
      onClick={async () => {
        try {
          await writeClipboard(text);
        } catch {
          // Clipboard blocked (permission denied or insecure context).
          return;
        }
        setCopied(true);
        if (resetTimer.current) clearTimeout(resetTimer.current);
        resetTimer.current = setTimeout(() => setCopied(false), 1500);
      }}
      aria-label={
        copied ? t("copied") : ariaLabel ?? (label ? undefined : t("copy"))
      }
      className={cn(
        "rounded-[11px] text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <IconSwap value={copied ? "check" : "copy"} className="h-3.5 w-3.5">
        {copied
          ? <Check className="h-3.5 w-3.5 text-(--color-success)" />
          : <Copy className="h-3.5 w-3.5" />
        }
      </IconSwap>
      {label ? <span>{copied ? t("copied") : label}</span> : null}
    </Button>
  );
}

/**
 * Writes `text` to the clipboard and returns its length. Text that still has
 * to load goes in as a promise through ClipboardItem: Safari only allows a
 * clipboard write that starts inside the click, not one after an await.
 */
async function writeClipboard(text: string | (() => Promise<string>)): Promise<number> {
  if (typeof text === "string") {
    await navigator.clipboard.writeText(text);
    return text.length;
  }
  const loading = text();
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/plain": loading.then((value) => new Blob([value], { type: "text/plain" })),
      }),
    ]);
    return (await loading).length;
  }
  const value = await loading;
  await navigator.clipboard.writeText(value);
  return value.length;
}
