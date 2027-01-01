"use client";

import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { SpeedQuickToggle } from "@/components/app/chrome/speed-control";
import { STAGE_TOOL, StageButton } from "@/components/app/docs/stage";
import { PageTitle } from "@/components/app/page-title";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { LIT } from "@/lib/material";
import { cn } from "@/lib/utils";
import { CodePanel } from "./code-panel";
import { Controls } from "./controls";
import type { ControlValue, Values } from "./core";
import { PLAYGROUND_ITEMS } from "./items";

export function Playground() {
  const t = useTranslations("Pages.playground");
  // items carry translated copy, so they are built per translator
  const items = useMemo(() => PLAYGROUND_ITEMS.map((make) => make(t)), [t]);
  const [activeSlug, setActiveSlug] = useState(items[0].slug);
  const [replayKey, setReplayKey] = useState(0);
  // per-type values so switching types preserves each one's tweaks
  const [valuesByType, setValuesByType] = useState<Record<string, Values>>(() =>
    Object.fromEntries(items.map((it) => [it.slug, { ...it.defaults }])),
  );

  const active = useMemo(
    () => items.find((it) => it.slug === activeSlug) ?? items[0],
    [items, activeSlug],
  );
  const values = valuesByType[active.slug];

  const replay = () => setReplayKey((k) => k + 1);

  const select = (slug: string) => {
    setActiveSlug(slug);
    replay();
  };

  const setValue = (key: string, value: ControlValue) => {
    // strip float artifacts from step snapping (0.30000000000000004 -> 0.3)
    const clean =
      typeof value === "number" ? Math.round(value * 1e6) / 1e6 : value;
    setValuesByType((prev) => {
      const merged = { ...prev[active.slug], [key]: clean };
      // let the type reconcile dependent controls (e.g. property -> frames)
      const nextValues = active.coerce ? active.coerce(key, merged) : merged;
      return { ...prev, [active.slug]: nextValues };
    });
    replay();
  };

  const applyPreset = (presetValues: Values) => {
    setValuesByType((prev) => ({
      ...prev,
      [active.slug]: { ...prev[active.slug], ...presetValues },
    }));
    replay();
  };

  const Preview = active.Preview;

  return (
    <>
      <PageTitle title={t("header.title")} line={t("header.body")} />
      <Tabs value={active.slug} onValueChange={(next) => next && select(String(next))} className="mt-9 gap-0">
        {/* More kinds than a phone is wide: they scroll. */}
        <div className="scrollbar-hide -mx-(--gutter) min-w-0 overflow-x-auto px-(--gutter)">
          <TabsList aria-label={t("motionTypes")}>
            {items.map((item) => (
              <TabsTab key={item.slug} value={item.slug}>
                {item.label}
              </TabsTab>
            ))}
          </TabsList>
        </div>
        <TabsPanel value={active.slug} className="min-w-0 pt-5">
          <p className="max-w-[44em] leading-relaxed text-pretty text-muted-foreground">{active.blurb}</p>

          <div className="relative mt-6 rounded-[20px] bg-card">
            <div className="absolute top-3 right-3 z-10 flex">
              <SpeedQuickToggle className={STAGE_TOOL} />
              <StageButton label={t("replay")} onClick={replay}>
                <RotateCcw aria-hidden="true" className="size-4" />
              </StageButton>
            </div>
            <div className="overflow-hidden px-6 py-16">
              <Preview values={values} replayKey={replayKey} />
            </div>
          </div>

          <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-10 xl:grid-cols-2 xl:items-start">
            <div className="space-y-7">
              {active.presets.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {active.presets.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => applyPreset(preset.values)}
                      className={cn("inline-flex h-8 cursor-pointer items-center rounded-full bg-surface-2 px-3.5 text-[13px] font-medium transition-colors hover:bg-surface-3 pointer-coarse:h-10", LIT)}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              ) : null}
              <Controls controls={active.controls} values={values} onChange={setValue} />
            </div>
            <CodePanel code={active.toCode(values)} />
          </div>

          {/* What each line of the code does, in plain words. */}
          <dl className="mt-12 border-b border-border">
            {active.explain(values).map((point) => (
              <div
                key={point.code}
                className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-1 border-t border-border py-4 md:grid-cols-[14rem_minmax(0,1fr)]"
              >
                <dt className="font-mono text-[14px] leading-6 wrap-anywhere">{point.code}</dt>
                <dd className="text-[15px] leading-relaxed text-pretty text-muted-foreground">{point.text}</dd>
              </div>
            ))}
          </dl>
        </TabsPanel>
      </Tabs>
    </>
  );
}
