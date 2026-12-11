"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { BAR_ICON_BUTTON } from "@/components/app/chrome/bar-button";
import { SiteTooltip } from "@/components/app/chrome/site-tooltip";
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@/components/ui/menu";
import { cn } from "@/lib/utils";

const THEMES = [
  { value: "light", label: "light", icon: Sun },
  { value: "dark", label: "dark", icon: Moon },
  { value: "system", label: "system", icon: Monitor },
] as const;

/** One icon button that opens a Light, Dark and System v1 Menu. */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("Chrome.theme");
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const current = mounted ? (theme ?? "system") : "system";
  const Icon = THEMES.find((item) => item.value === current)?.icon ?? Monitor;

  return (
    <div className={cn("inline-flex", className)}>
      <Menu>
        <SiteTooltip content={t("label")} side="bottom">
          <MenuTrigger
            render={
              <button
                type="button"
                aria-label={t("label")}
                className={cn(
                  BAR_ICON_BUTTON,
                  "data-[open]:bg-surface-2 data-[open]:text-foreground",
                )}
              >
                <Icon aria-hidden="true" />
              </button>
            }
          />
        </SiteTooltip>
        <MenuContent align="end" className="min-w-36">
          <MenuRadioGroup
            value={current}
            onValueChange={(next) => {
              if (next) setTheme(next);
            }}
          >
            {THEMES.map(({ value, label, icon: ThemeIcon }) => (
              <MenuRadioItem key={value} value={value}>
                <ThemeIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                {t(label)}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
    </div>
  );
}
