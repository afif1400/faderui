"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useTranslations } from "use-intl";
import { BAR_ICON_BUTTON } from "@/components/app/chrome/bar-button";
import { useSiteSound } from "@/components/app/chrome/site-sound";
import { SiteTooltip } from "@/components/app/chrome/site-tooltip";
import { Toggle } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";

/** The header's sound switch built on Fader UI's v1 `Toggle` and `Tooltip`. */
export function SoundToggle() {
  const t = useTranslations("Chrome.sound");
  const { enabled, setEnabled } = useSiteSound();

  return (
    <SiteTooltip content={enabled ? t("mute") : t("unmute")} side="bottom">
      <Toggle
        variant="ghost"
        size="sm"
        pressed={!enabled}
        onPressedChange={(muted) => setEnabled(!muted)}
        aria-label={t("label")}
        className={cn(
          BAR_ICON_BUTTON,
          "border-transparent data-[pressed]:bg-transparent data-[pressed]:text-muted-foreground",
        )}
      >
        {enabled ? (
          <Volume2 aria-hidden="true" className="size-4" />
        ) : (
          <VolumeX aria-hidden="true" className="size-4" />
        )}
      </Toggle>
    </SiteTooltip>
  );
}
