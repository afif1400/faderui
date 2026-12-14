"use client";

import { RotateCw } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { SpeedQuickToggle } from "@/components/app/chrome/speed-control";
import {
  DOC_FOCUS,
  DocColumns,
  DocCrumbs,
  DocTitle,
  STAGE_DOTS,
} from "@/components/app/docs/doc-layout";
import { RailCard } from "@/components/app/docs/doc-rail";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { CodePanel } from "./code-panel";
import { Controls } from "./controls";
import type { ControlValue, ExplainPoint, Preset, Values } from "./core";
import { PLAYGROUND_ITEMS, PLAYGROUND_SOON } from "./items";

/** Plain-English decode of the current code - the teaching layer. */
function ExplainPanel({ points }: { points: ExplainPoint[] }) {
  const t = useTranslations("Pages.playground");

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h3 className="text-sm font-semibold text-foreground">
        {t("howItWorks")}
      </h3>
      <ul className="mt-3.5 flex flex-col gap-3.5">
        {points.map((p) => (
          <li key={p.code}>
            <code className="inline-block rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-foreground">
              {p.code}
            </code>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              {p.text}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Quick-start preset chips. Plain starting points to play from - the type's
 *  own defaults load first. */
function PresetSection({
  presets,
  onApply,
}: {
  presets: Preset[];
  onApply: (values: Values) => void;
}) {
  const t = useTranslations("Pages.playground");

  if (presets.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-ink-3">
        {t("try")}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => onApply(p.values)}
            className="inline-flex h-8 cursor-pointer items-center rounded-full border border-border bg-background px-3.5 font-mono text-xs text-foreground transition-colors hover:border-border-strong hover:bg-surface-2"
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Playground() {
  const t = useTranslations("Pages.playground");
  const td = useTranslations("Docs");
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

  const rail = (
    <nav aria-label={t("motionTypes")} className="hidden lg:block">
      <RailCard title={t("motionTypes")}>
        <ul className="grid gap-0.5 border-l border-border">
          {items.map((it) => {
            const isCurrent = it.slug === active.slug;
            return (
              <li key={it.slug}>
                <button
                  type="button"
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => select(it.slug)}
                  className={cn(
                    "-ml-px block w-full cursor-pointer rounded-r-md border-l-2 px-3 py-1.5 text-left text-[13px] transition-colors duration-150",
                    isCurrent
                      ? "border-foreground font-medium text-foreground"
                      : "border-transparent text-ink-3 hover:text-foreground",
                    DOC_FOCUS,
                  )}
                >
                  {it.label}
                </button>
              </li>
            );
          })}
          {PLAYGROUND_SOON.length > 0 ? (
            <li className="mt-3 px-3 text-[11px] font-medium uppercase tracking-wider text-ink-3">
              {t("soon")}
            </li>
          ) : null}
          {PLAYGROUND_SOON.map((it) => (
            <li key={it.slug}>
              <span className="block cursor-not-allowed px-3 py-1.5 text-[13px] text-muted-foreground/40">
                {it.label}
              </span>
            </li>
          ))}
        </ul>
      </RailCard>
    </nav>
  );

  return (
    <div className="site-wrap pt-6 pb-8">
      <DocCrumbs
        items={[
          { name: td("component.home"), href: "/" },
          { name: t("header.title") },
        ]}
      />
      <DocColumns railLabel={t("motionTypes")} rail={rail}>
        <DocTitle title={t("header.title")} summary={t("header.body")} />

        {/* Mobile / tablet type switcher */}
        <div className="mt-6 lg:hidden">
          <Select
            value={active.slug}
            onValueChange={(next) => {
              if (typeof next === "string") select(next);
            }}
          >
            <SelectTrigger aria-label={t("motionTypes")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {items.map((it) => (
                <SelectItem key={it.slug} value={it.slug}>
                  {it.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="mt-8 min-w-0">
          {/* vocab: define the type for first-timers */}
          <div className="mb-5">
            <h2 className="font-sans text-xl font-semibold tracking-[-0.025em] text-foreground">
              {active.label}
            </h2>
            <p className="mt-1.5 max-w-[42em] text-sm leading-6 text-muted-foreground">
              {active.blurb}
            </p>
          </div>

          <div className="flex flex-col gap-5">
            {/* Preview on Fader UI's studio dotted stage with Slow-mo + Replay. */}
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
                <span className="text-[13.5px] font-medium text-muted-foreground">
                  {t("preview")}
                </span>
                <div className="flex items-center gap-1.5">
                  <SpeedQuickToggle />
                  <button
                    type="button"
                    onClick={replay}
                    className={cn(
                      "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground",
                      DOC_FOCUS,
                    )}
                  >
                    <RotateCw aria-hidden="true" className="size-3.5" />
                    {t("replay")}
                  </button>
                </div>
              </div>
              <div style={STAGE_DOTS} className="overflow-hidden px-6 py-10">
                <Preview values={values} replayKey={replayKey} />
              </div>
            </div>

            {/* Controls card */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <PresetSection presets={active.presets} onApply={applyPreset} />
              <div className={cn(active.presets.length > 0 && "mt-4 border-t border-border pt-4")}>
                <Controls
                  controls={active.controls}
                  values={values}
                  onChange={setValue}
                />
              </div>
            </div>

            {/* Generated code beside its plain-English breakdown on desktop. */}
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
              <CodePanel code={active.toCode(values)} />
              <ExplainPanel points={active.explain(values)} />
            </div>
          </div>
        </div>
      </DocColumns>
    </div>
  );
}
