"use client";

import type { ChangeDetails } from "@ui-sdk/core";
import {
  type ListData,
  SelectEmpty,
  SelectInput,
  SelectItemIndicator,
  SelectItemText,
  SelectList,
  SelectItem as UiSelectItem,
} from "@ui-sdk/react/select";
import { AudioLines, Brain, Check, Eye, Layers, Search, Wrench } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, useMemo, useState } from "react";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { Select, SelectContent, SelectGroup, SelectGroupLabel, SelectTrigger } from "@/components/ui/select";
import { EASE_OUT } from "@/lib/ease";
import { useLocale, useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { ROW_CLASS } from "@/lib/ui-sdk-popup";
import { cn } from "@/lib/utils";

/** Default English labels for ModelSelector. */
export const modelSelectorMessages = {
  model: "Model",
  placeholder: "Choose a model",
  search: "Search models",
  searchPlaceholder: "Search models…",
  empty: "No model matches “{query}”",
  effort: "Effort",
  effortMinimal: "Minimal",
  effortLow: "Low",
  effortMedium: "Medium",
  effortHigh: "High",
  effortMax: "Max",
  abilityVision: "Vision",
  abilityTools: "Tools",
  abilityLongContext: "Long context",
  abilityReasoning: "Reasoning",
  abilityAudio: "Audio",
  contextWindow: "{size} context",
};

/** Something a model can do, shown as an icon on its row and matched by search. */
export type ModelAbility = "vision" | "tools" | "long-context" | "reasoning" | "audio";

/** How hard a model thinks before it answers, for models that offer a choice. */
export type ModelEffort = "minimal" | "low" | "medium" | "high" | "max";

/** One model in the list. */
export type ModelSelectorModel = {
  /** Identifies the model; the selected value. */
  id: string;
  /** Name shown on the row and in the trigger. */
  name: string;
  /** Who makes it; models are grouped under this heading. */
  provider: string;
  /** One short line on what the model is good at. */
  description?: string;
  /** What the model can do, shown as icons in this order. */
  abilities?: readonly ModelAbility[];
  /** Context window in tokens, shown in short form such as 200K. */
  contextWindow?: number;
  /** Short price hint shown at the end of the row, such as "$3 / M". */
  price?: string;
  /** Effort levels the model offers, lowest first. Leave it out for a model with none. */
  efforts?: readonly ModelEffort[];
  /** Effort picked when this model is chosen and the current effort is not one it offers. Default: the middle level */
  defaultEffort?: ModelEffort;
  /** Shows the model but keeps it from being chosen. */
  disabled?: boolean;
};

const ABILITY_ICON = {
  vision: Eye,
  tools: Wrench,
  "long-context": Layers,
  reasoning: Brain,
  audio: AudioLines,
} as const;

const ABILITY_LABEL = {
  vision: "abilityVision",
  tools: "abilityTools",
  "long-context": "abilityLongContext",
  reasoning: "abilityReasoning",
  audio: "abilityAudio",
} as const;

const EFFORT_LABEL = {
  minimal: "effortMinimal",
  low: "effortLow",
  medium: "effortMedium",
  high: "effortHigh",
  max: "effortMax",
} as const;

/** The effort a model starts on: its own default, else the middle of its levels. */
function startingEffort(model: ModelSelectorModel | undefined) {
  const efforts = model?.efforts ?? [];
  if (!efforts.length) return undefined;
  if (model?.defaultEffort && efforts.includes(model.defaultEffort)) return model.defaultEffort;
  return efforts[Math.floor((efforts.length - 1) / 2)];
}

/** Two letters from the provider's name, so a row has a mark without anyone's logo. */
function monogram(provider: string) {
  const words = provider.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}` : provider.trim().slice(0, 2);
  return letters.toUpperCase();
}

function Monogram({ provider, className }: { provider: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 font-mono text-[9px] font-semibold tracking-tight text-muted-foreground",
        className,
      )}
    >
      {monogram(provider)}
    </span>
  );
}

export type ModelSelectorProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> & {
  /** Every model on offer, in the order they appear; models group under their provider. */
  models: readonly ModelSelectorModel[];
  /** Selected model id. Pass it to control the selector. */
  value?: string | null;
  /** Model selected at first, when uncontrolled. */
  defaultValue?: string | null;
  /** Runs when a person, the keyboard or an agent picks a model; `details.cancel()` keeps the old one. */
  onValueChange?: (value: string | null, details: ChangeDetails<string>) => void;
  /** Selected effort. Pass it to control the effort; it shows only while the model offers efforts. */
  effort?: ModelEffort | null;
  /** Effort at first, when uncontrolled. Default: the first model's starting effort */
  defaultEffort?: ModelEffort | null;
  /** Runs when the effort changes, and when a newly picked model does not offer the current one, with that model's starting effort. */
  onEffortChange?: (effort: ModelEffort | null, details?: ChangeDetails<string>) => void;
  /** Disables the model list and the effort control, for people and agents. Default: false */
  disabled?: boolean;
  /** Play the mechanical tick when the model or effort changes. Default: false */
  sound?: boolean;
  /** Localized label overrides. */
  labels?: Partial<typeof modelSelectorMessages>;
};

/**
 * Pill model picker for an AI chat or coding agent: a searchable list grouped
 * by provider with each model's abilities, context size and price, and an
 * effort control beside it for models that offer one. Built on UI SDK's
 * Select and Segmented Control, so an agent reads and picks both.
 */
export function ModelSelector({
  models,
  value,
  defaultValue,
  onValueChange,
  effort: effortProp,
  defaultEffort,
  onEffortChange,
  disabled = false,
  sound = false,
  labels,
  className,
  ...props
}: ModelSelectorProps) {
  const t = useMessages("model-selector", modelSelectorMessages, labels);
  const { locale } = useLocale();
  const { reduced, swap } = useMotionPresets();
  const controlled = value !== undefined;
  const [ownValue, setOwnValue] = useState<string | null>(() => defaultValue ?? null);
  const current = controlled ? value : ownValue;
  const model = models.find((each) => each.id === current);

  const effortControlled = effortProp !== undefined;
  const [ownEffort, setOwnEffort] = useState<ModelEffort | null>(
    () => defaultEffort ?? startingEffort(models.find((each) => each.id === (defaultValue ?? null))) ?? null,
  );
  const effort = effortControlled ? effortProp : ownEffort;
  const efforts = model?.efforts ?? [];

  const compact = useMemo(
    () => new Intl.NumberFormat(locale ?? "en", { notation: "compact", maximumFractionDigits: 1 }),
    [locale],
  );

  // Provider order follows the first model of each provider.
  const groups = useMemo(() => {
    const byProvider = new Map<string, ModelSelectorModel[]>();
    for (const each of models) {
      const list = byProvider.get(each.provider) ?? [];
      list.push(each);
      byProvider.set(each.provider, list);
    }
    return [...byProvider.entries()].map(([provider, list]) => ({ provider, models: list }));
  }, [models]);

  // Search matches the provider, the description and the abilities as well as the name.
  const items = useMemo<ListData<string>>(
    () =>
      groups.map(({ provider, models: list }) => ({
        type: "group" as const,
        label: provider,
        items: list.map((each) => ({
          value: each.id,
          label: each.name,
          disabled: each.disabled,
          keywords: [
            provider,
            ...(each.description ? [each.description] : []),
            ...(each.abilities ?? []).map((ability) => t(ABILITY_LABEL[ability])),
          ],
        })),
      })),
    [groups, t],
  );

  const handleValueChange = (next: string | null, details: ChangeDetails<string>) => {
    onValueChange?.(next, details);
    if (details.canceled) return;
    if (!controlled) setOwnValue(next);
    const nextModel = models.find((each) => each.id === next);
    const offered = nextModel?.efforts ?? [];
    if (offered.length && (!effort || !offered.includes(effort))) {
      const start = startingEffort(nextModel) ?? null;
      if (!effortControlled) setOwnEffort(start);
      onEffortChange?.(start);
    }
  };

  return (
    <div
      {...props}
      data-slot="model-selector"
      className={cn("inline-flex max-w-full flex-wrap items-center gap-2", className)}
    >
      <Select<string>
        items={items}
        value={controlled ? value : undefined}
        defaultValue={controlled ? undefined : (defaultValue ?? null)}
        onValueChange={handleValueChange as never}
        disabled={disabled}
        sound={sound}
        placeholder={t("placeholder")}
      >
        <SelectTrigger aria-label={t("model")} className="w-auto min-w-0 max-w-full gap-2.5 ps-1.5 pe-3">
          <span className="flex min-w-0 items-center gap-2">
            <Monogram provider={model?.provider ?? "?"} className={model ? undefined : "opacity-0"} />
            {/* The name rolls up when the model changes. */}
            <span className="relative grid min-w-0 overflow-hidden">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={model?.id ?? "none"}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: "70%", filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: "-70%", filter: "blur(4px)" }}
                  transition={reduced ? { duration: 0.12, ease: EASE_OUT } : swap}
                  className={cn("truncate text-left font-medium", !model && "font-normal text-muted-foreground")}
                >
                  {model?.name ?? t("placeholder")}
                </motion.span>
              </AnimatePresence>
            </span>
          </span>
        </SelectTrigger>
        <SelectContent
          align="start"
          className="flex w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden p-0"
        >
          <div className="flex items-center gap-2 border-b border-border px-3.5">
            <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <SelectInput
              aria-label={t("search")}
              placeholder={t("searchPlaceholder")}
              className="h-11 min-w-0 flex-1 bg-transparent text-sm pointer-coarse:text-base text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>
          {/* The empty part stays in the page as a live region; it shows only while nothing matches. */}
          <SelectEmpty className="hidden px-4 py-6 text-center text-sm text-muted-foreground data-[empty]:block">
            {(state) => (state.empty ? t("empty", { query: state.query }) : null)}
          </SelectEmpty>
          <SelectList className="max-h-[min(22rem,calc(var(--available-height,22rem)-3rem))] overflow-y-auto overscroll-contain p-1.5">
            {groups.map(({ provider, models: list }) => (
              <SelectGroup key={provider}>
                <SelectGroupLabel>{provider}</SelectGroupLabel>
                {list.map((each) => (
                  <ModelRow key={each.id} model={each} compact={compact} t={t} />
                ))}
              </SelectGroup>
            ))}
          </SelectList>
        </SelectContent>
      </Select>
      <AnimatePresence initial={false}>
        {efforts.length ? (
          <motion.div
            key="effort"
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: -6, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: -4, scale: 0.96, transition: { duration: 0.12 } }}
            transition={reduced ? { duration: 0.14, ease: EASE_OUT } : swap}
            className="max-w-full"
          >
            <SegmentedControl<ModelEffort>
              // A new set of levels starts from the effort the model was given.
              key={efforts.join(" ")}
              aria-label={t("effort")}
              value={effortControlled ? (effort ?? null) : undefined}
              defaultValue={effortControlled ? undefined : (effort ?? null)}
              onValueChange={(next, details) => {
                onEffortChange?.(next, details);
                if (details.canceled) return;
                if (!effortControlled) setOwnEffort(next);
              }}
              disabled={disabled}
              sound={sound}
              className="max-w-full overflow-x-auto"
            >
              {efforts.map((level) => (
                <SegmentedControlItem
                  key={level}
                  value={level}
                  // The tray scrolls when it must, which would cut a ring drawn outside the item.
                  className={cn("group/effort focus-visible:-outline-offset-2", efforts.length > 3 && "max-sm:px-2.5")}
                >
                  <EffortBars level={efforts.indexOf(level)} of={efforts.length} />
                  {/* Five words do not fit on a phone, so there the bars stand in for the levels not chosen. */}
                  <span className={cn(efforts.length > 3 && "max-sm:sr-only max-sm:group-data-[checked]/effort:not-sr-only")}>
                    {t(EFFORT_LABEL[level])}
                  </span>
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** Rising bars that fill up to the level, so the levels read in order without colour. */
function EffortBars({ level, of }: { level: number; of: number }) {
  return (
    <span aria-hidden="true" className="inline-flex h-3 items-end gap-px">
      {Array.from({ length: of }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: bars are positions.
          key={index}
          className={cn(
            "w-[3px] rounded-full bg-current transition-opacity duration-150",
            index <= level ? "opacity-90" : "opacity-25",
          )}
          style={{ height: `${Math.round(35 + ((index + 1) / of) * 65)}%` }}
        />
      ))}
    </span>
  );
}

type Translate = (key: keyof typeof modelSelectorMessages & string, values?: Record<string, string | number>) => string;

function ModelRow({
  model,
  compact,
  t,
}: {
  model: ModelSelectorModel;
  compact: Intl.NumberFormat;
  t: Translate;
}) {
  const abilities = model.abilities ?? [];
  return (
    <UiSelectItem
      value={model.id}
      label={model.name}
      disabled={model.disabled}
      data-menu-row=""
      className={cn(
        ROW_CLASS,
        "group/row relative flex cursor-pointer select-none items-start gap-3 rounded-xl px-2.5 py-2.5 text-sm text-foreground outline-none",
        "transition-colors duration-150 data-[highlighted]:bg-surface-2",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
      )}
    >
      <Monogram provider={model.provider} className="mt-px group-data-[selected]/row:border-foreground/30 group-data-[selected]/row:text-foreground" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 items-baseline gap-2">
          <SelectItemText className="min-w-0 truncate font-medium">
            {(state) =>
              state.segments.map((segment, index) =>
                segment.match ? (
                  // biome-ignore lint/suspicious/noArrayIndexKey: segments are positions in one string.
                  <mark key={index} className="rounded-sm bg-foreground/12 text-inherit">
                    {segment.text}
                  </mark>
                ) : (
                  segment.text
                ),
              )
            }
          </SelectItemText>
          {model.price ? (
            <span className="ms-auto shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
              {model.price}
            </span>
          ) : null}
        </span>
        {model.description ? (
          <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">{model.description}</span>
        ) : null}
        {abilities.length || model.contextWindow ? (
          <span className="flex flex-wrap items-center gap-1 pt-0.5 text-muted-foreground">
            {abilities.map((ability) => {
              const Icon = ABILITY_ICON[ability];
              return (
                <span
                  key={ability}
                  className="inline-flex h-5 items-center gap-1 rounded-full border border-border bg-background/60 px-1.5 text-[10.5px] leading-none"
                >
                  <Icon aria-hidden="true" className="size-3" />
                  {t(ABILITY_LABEL[ability])}
                </span>
              );
            })}
            {model.contextWindow ? (
              <span className="inline-flex h-5 items-center px-1 font-mono text-[10.5px] leading-none tabular-nums">
                {t("contextWindow", { size: compact.format(model.contextWindow) })}
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
      <SelectItemIndicator className="mt-1 inline-flex shrink-0 items-center text-foreground">
        <Check aria-hidden="true" className="size-4" />
      </SelectItemIndicator>
    </UiSelectItem>
  );
}
