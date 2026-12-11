"use client";

import { Bell, Download } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { BookmarkButton } from "@/components/micro/bookmark-button";
import { HoldToConfirm } from "@/components/micro/hold-to-confirm";
import { LikeButton } from "@/components/micro/like-button";
import { ReactionPill } from "@/components/micro/reaction-pill";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import { Rating } from "@/components/ui/rating";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { createToaster, ToastRegion } from "@/components/ui/toast";

const STAGE_DOTS: CSSProperties = {
  backgroundImage:
    "radial-gradient(color-mix(in oklab, var(--foreground) 9%, transparent) 1px, transparent 1.2px)",
  backgroundSize: "22px 22px",
  backgroundPosition: "11px 11px",
};

/** One tile: Fader UI's studio card frame, dotted stage, and label. */
function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="mb-4 flex break-inside-avoid flex-col overflow-hidden rounded-[20px] border border-border bg-card">
      <div
        style={STAGE_DOTS}
        className="flex flex-col items-center justify-center gap-4 px-5 py-8"
      >
        {children}
      </div>
      <h2 className="border-t border-border/70 bg-background/60 px-4 py-3 text-sm font-medium tracking-tight text-foreground">
        {label}
      </h2>
    </section>
  );
}

/**
 * Real v1 Fader UI components, unchanged, so the Theme Studio board shows
 * exactly what a theme does to them — including portaled menus and toasts.
 */
export function ThemeBoard() {
  const t = useTranslations("Pages.themes.board");
  const [notify, setNotify] = useState(true);
  const [sync, setSync] = useState(false);
  const [plan, setPlan] = useState("pro");
  const [sort, setSort] = useState("recent");
  const [motionMode, setMotionMode] = useState("springs");
  const [toaster] = useState(() => createToaster({ duration: 3200 }));

  useEffect(() => () => toaster.dismiss(), [toaster]);

  return (
    <div className="columns-1 gap-4 md:columns-2 2xl:columns-3">
      <Tile label={t("buttons")}>
        <div className="grid w-full max-w-68 grid-cols-2 gap-2">
          <Button sound variant="primary" className="w-full">
            {t("continue")}
          </Button>
          <Button sound variant="secondary" className="w-full">
            <Download className="size-4" aria-hidden="true" />
            {t("download")}
          </Button>
          <Button sound variant="outline" className="w-full">
            {t("outline")}
          </Button>
          <Button sound variant="ghost" className="w-full">
            {t("ghost")}
          </Button>
        </div>
      </Tile>

      <Tile label={t("settings")}>
        <div className="flex w-full max-w-64 flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="theme-notify">{t("notifications")}</Label>
            <Switch id="theme-notify" sound checked={notify} onCheckedChange={setNotify} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="theme-sync">{t("sync")}</Label>
            <Switch id="theme-sync" sound checked={sync} onCheckedChange={setSync} />
          </div>
        </div>
        <div className="w-full max-w-64">
          <Slider sound defaultValue={60} step={5} aria-label={t("volume")} />
        </div>
      </Tile>

      <Tile label={t("tabs")}>
        <Tabs sound defaultValue="overview" className="w-full items-center">
          <TabsList>
            <TabsTab value="overview">{t("overview")}</TabsTab>
            <TabsTab value="activity">{t("activity")}</TabsTab>
            <TabsTab value="billing">{t("billing")}</TabsTab>
          </TabsList>
          <TabsPanel value="overview" className="pt-2 text-center text-sm text-muted-foreground">
            {t("overviewBody")}
          </TabsPanel>
          <TabsPanel value="activity" className="pt-2 text-center text-sm text-muted-foreground">
            {t("activityBody")}
          </TabsPanel>
          <TabsPanel value="billing" className="pt-2 text-center text-sm text-muted-foreground">
            {t("billingBody")}
          </TabsPanel>
        </Tabs>
      </Tile>

      <Tile label={t("reactions")}>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <LikeButton sound count={128} />
          <BookmarkButton sound />
          <ReactionPill sound emoji="⚡" label="Spark" count={24} />
        </div>
        <Rating sound defaultValue={4} />
      </Tile>

      <Tile label={t("menus")}>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="w-44">
            <Select
              sound
              value={plan}
              onValueChange={(next) => {
                if (typeof next === "string") setPlan(next);
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="free">{t("planFree")}</SelectItem>
                <SelectItem value="pro">{t("planPro")}</SelectItem>
                <SelectItem value="team">{t("planTeam")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Menu sound>
            <MenuTrigger render={<Button variant="outline">{t("sort")}</Button>} />
            <MenuContent className="w-48">
              <MenuRadioGroup
                value={sort}
                onValueChange={(next) => {
                  if (next) setSort(next);
                }}
              >
                <MenuRadioItem value="recent">{t("sortRecent")}</MenuRadioItem>
                <MenuRadioItem value="popular">{t("sortPopular")}</MenuRadioItem>
              </MenuRadioGroup>
              <MenuSeparator />
              <MenuItem value="export">{t("export")}</MenuItem>
            </MenuContent>
          </Menu>
        </div>
      </Tile>

      <Tile label={t("checkout")}>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <HoldToConfirm sound variant="primary" labels={{ confirmed: t("toastTitle") }}>
            {t("continue")}
          </HoldToConfirm>
        </div>
      </Tile>

      <Tile label={t("poll")}>
        <SegmentedControl
          sound
          aria-label={t("poll")}
          value={motionMode}
          onValueChange={(next) => {
            if (next) setMotionMode(next);
          }}
        >
          <SegmentedControlItem value="springs">{t("pollSprings")}</SegmentedControlItem>
          <SegmentedControlItem value="curves">{t("pollCurves")}</SegmentedControlItem>
          <SegmentedControlItem value="both">{t("pollBoth")}</SegmentedControlItem>
        </SegmentedControl>
      </Tile>

      <Tile label={t("toast")}>
        <ToastRegion toaster={toaster} />
        <Button
          sound
          variant="secondary"
          onClick={() =>
            toaster.success(t("toastTitle"), {
              description: t("toastBody"),
            })
          }
        >
          <Bell className="size-4" aria-hidden="true" />
          {t("showToast")}
        </Button>
      </Tile>
    </div>
  );
}
