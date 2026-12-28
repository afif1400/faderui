"use client";

import { elementOf } from "@ui-sdk/react/observe";
import { ArrowRight } from "lucide-react";
import { type CSSProperties, memo, type ReactNode, Suspense, use, useSyncExternalStore } from "react";
import { useTranslations } from "use-intl";
import { SiteTooltip } from "@/components/app/chrome/site-tooltip";
import { lazyComponent } from "@/components/previews/lazy";
import { AgentCursor } from "@/components/ui/agent-cursor";
import { AgentStatusBar } from "@/components/ui/agent-status-bar";
import { Button } from "@/components/ui/button";
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
} from "@/components/ui/color-picker";
import { Knob } from "@/components/ui/knob";
import { findCategory } from "@/lib/registry";
import { cn } from "@/lib/utils";
import { Control, Fader, Piece } from "./hero-parts";
import { LandingButton } from "./landing-button";
import { type HeroAgent, heroAllow, INK, inSight, useHeroAgent } from "./use-hero-agent";

const COMPONENT_COUNT = findCategory("components")?.components.length ?? 0;
/** The roundest a card gets, px. */
const MAX_CORNERS = 28;
/** What a phone picks from. The picker's large area would catch every finger that scrolls the page. */
const SWATCHES = [INK, "#ff5b1f", "#e11d48", "#7c3aed", "#2563eb", "#15803d"];

const sample = (name: keyof typeof import("./desk-samples")) =>
  lazyComponent(() => import("./desk-samples").then((samples) => samples[name]));
const CodeSample = sample("CodeSample");
const CropSample = sample("CropSample");
const PublishSample = sample("PublishSample");
const StyleSample = sample("StyleSample");
const SwitchSample = sample("SwitchSample");
const WheelSample = sample("WheelSample");

/** Where the columns would end above the bottom of the window. */
const TALL = "(min-width: 64rem) and (min-height: 57.5rem)";
function subscribeTall(onChange: () => void) {
  const query = window.matchMedia(TALL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** More of the library for a tall window. The others don't load it. */
function Tall({ children }: { children: ReactNode }) {
  return useSyncExternalStore(subscribeTall, () => window.matchMedia(TALL).matches, () => false) ? children : null;
}

const waits = new Map<string, Promise<void>>();
/** Settles once the window is at least this wide. */
function untilWide(query: string) {
  const known = waits.get(query);
  if (known) return known;
  const wait = new Promise<void>((resolve) => {
    window.matchMedia(query).addEventListener("change", () => resolve(), { once: true });
  });
  waits.set(query, wait);
  return wait;
}

function Gate({ from, children }: { from: string; children: ReactNode }) {
  const query = `(min-width: ${from})`;
  if (typeof window !== "undefined" && !window.matchMedia(query).matches) use(untilWide(query));
  return children;
}

/** A part that CSS hides in a narrower window. There it stays the server's HTML, and its code is never loaded. */
function From({ width, children }: { width: string; children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Gate from={width}>{children}</Gate>
    </Suspense>
  );
}

/** Dark or white text, whichever is easier to read on a color. */
function textOn(color: string) {
  const [red, green, blue] = [1, 3, 5].map((at) => (Number.parseInt(color.slice(at, at + 2), 16) / 255) ** 2.2);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.18 ? INK : "#ffffff";
}

/** Ask, stop, answer, undo: one bar, which is the library's own part for it. */
function HeroBar({ hero }: { hero: HeroAgent }) {
  const t = useTranslations("Landing.hero.bar");
  const { before, kept, phase, step } = hero;
  const changes = Object.keys(before).length;
  const working = phase === "working";
  const done = phase === "ready" && changes > 0;

  let rest = t("request");
  if (done) rest = t("changed", { count: changes });
  if (phase === "undone") rest = kept ? t("undoneKept") : t("undone");

  let action: ReactNode = null;
  if (done) {
    action = (
      <Button size="lg" onClick={(_event, { source }) => void hero.undo(source)}>
        {t("undo")}
      </Button>
    );
  } else if (phase === "ready") {
    action = (
      <Button size="lg" className="bg-(--ai) text-(color:--on-ai) hover:bg-(--ai)/88" onClick={() => void hero.run()}>
        {t("ask")}
      </Button>
    );
  }

  return (
    <div className="desk-bar">
      <AgentStatusBar
        status={working ? "working" : done ? "done" : "idle"}
        activity={working ? t(step ?? "looking") : undefined}
        // Someone who didn't ask hears that the AI works and what came of it, not every step.
        announceActivity={hero.asked}
        onStop={hero.stop}
        labels={{ idle: rest, done: rest }}
        className="h-16 max-w-none gap-3.5 ps-5.5 pe-2.5"
      >
        {action && <SiteTooltip content={t("scripted")}>{action}</SiteTooltip>}
      </AgentStatusBar>
    </div>
  );
}

/** The three controls that set the look of everything on the desk. */
function Controls({ hero }: { hero: HeroAgent }) {
  const t = useTranslations("Landing.hero.desk");
  const { look, before, travels, change, putBack } = hero;
  const colorName = (color: string) => (color === INK ? t("ink") : color.toUpperCase());
  return (
    <>
      <Piece slugs={["color-picker"]} at={0} plate awake className="p-5">
        <Control
          ref={hero.first}
          label={t("accent")}
          value={colorName(look.accent)}
          old={before.accent && colorName(before.accent)}
          onPutBack={() => putBack("accent")}
        >
          <ColorPicker
            aria-label={t("accent")}
            value={look.accent}
            onValueChange={(next, { source, reason }) => change("accent", next, source, reason === "item-press")}
            sound
            className="mt-4"
          >
            <ColorPickerArea className="h-32 max-sm:hidden">
              <ColorPickerAreaThumb />
            </ColorPickerArea>
            <ColorPickerSlider channel="hue" className="max-sm:hidden">
              <ColorPickerSliderThumb />
            </ColorPickerSlider>
            <ColorPickerSwatches className="justify-between sm:hidden">
              {SWATCHES.map((color) => (
                <ColorPickerSwatchItem
                  key={color}
                  value={color}
                  aria-label={colorName(color)}
                  // Ink is white in the dark, like on the pieces.
                  className={cn("size-9 rounded-full", color === INK && "dark:[--color-picker-color:var(--foreground)]!")}
                />
              ))}
            </ColorPickerSwatches>
          </ColorPicker>
        </Control>
      </Piece>
      <Piece slugs={["slider"]} at={1} plate awake className="p-5 pb-3">
        <Control
          label={t("corners")}
          value={t("px", { value: look.corners })}
          old={before.corners === undefined ? undefined : String(before.corners)}
          onPutBack={() => putBack("corners")}
        >
          <div className="mt-2">
            <Fader
              label={t("corners")}
              value={look.corners}
              before={before.corners}
              max={MAX_CORNERS}
              travels={travels}
              onValueChange={(next, { source }) => change("corners", next, source)}
            />
          </div>
        </Control>
      </Piece>
      <div className="grid grid-cols-2 gap-(--gap)">
        <Piece slugs={["knob"]} at={2} plate awake className="p-5">
          <Control
            label={t("depth")}
            value={String(look.depth)}
            old={before.depth === undefined ? undefined : String(before.depth)}
            onPutBack={() => putBack("depth")}
          >
            <Knob
              aria-label={t("depth")}
              value={look.depth}
              onValueChange={(next, { source }) => change("depth", next, source)}
              size="lg"
              editable={false}
              sound
              // The card already says the number.
              className="mt-7 mb-3 scale-155 self-center [&>span]:hidden"
            />
          </Control>
        </Piece>
        <Switches />
      </div>
    </>
  );
}

// The rest of the desk is there to look at and to play with. The look reaches it
// through CSS alone, so nothing the controls do renders these again.

const Switches = memo(function Switches() {
  return (
    <Piece slugs={["switch"]} at={3} plate className="flex h-full flex-col items-center justify-around p-5">
      <SwitchSample />
    </Piece>
  );
});

const UnderControls = memo(function UnderControls() {
  return (
    <>
      <Piece slugs={["segmented-control", "button"]} at={4} plate className="flex items-center justify-between p-3">
        <PublishSample />
      </Piece>
      <Piece slugs={["task-plan"]} at={5} />
      <Tall>
        <Piece slugs={["tree"]} at={6} plate className="p-3" />
      </Tall>
    </>
  );
});

const UnderHeadline = memo(function UnderHeadline() {
  return (
    <div className="desk-under">
      <div className="desk-col">
        <Piece slugs={["image-cropper"]} at={5} drags>
          <CropSample />
        </Piece>
        <Piece slugs={["sortable-list"]} at={7} plate drags className="p-2.5" />
        <Tall>
          <Piece slugs={["tap-tempo"]} at={8} />
        </Tall>
      </div>
      <div className="desk-col">
        <Piece slugs={["command"]} at={4} />
        <Piece slugs={["chat-message"]} at={6} plate className="p-4" />
        <Tall>
          <Piece slugs={["reasoning-trace"]} at={7} plate className="p-4" />
        </Tall>
      </div>
    </div>
  );
});

const Left = memo(function Left() {
  return (
    <div className="desk-col desk-left">
      <Piece slugs={["calendar"]} at={7} plate className="flex justify-center py-4" />
      <Piece slugs={["stat-card"]} at={8} />
      <Piece slugs={["tool-approval"]} at={9} />
      <Piece slugs={["avatar"]} at={10} plate className="grid place-items-center p-6" />
      <Tall>
        <Piece slugs={["accordion"]} at={11} />
      </Tall>
    </div>
  );
});

const FarLeft = memo(function FarLeft() {
  return (
    <div className="desk-col desk-far desk-far-left">
      <Piece slugs={["tool-call-card"]} at={9} />
      <Piece slugs={["jog-wheel"]} at={10} plate drags className="grid aspect-square place-items-center">
        <WheelSample />
      </Piece>
      <Piece slugs={["data-table"]} at={11} />
      <Piece slugs={["progress"]} at={12} plate className="grid place-items-center p-6" />
      <Tall>
        <Piece slugs={["terminal"]} at={13} />
        <Piece slugs={["xy-pad"]} at={14} drags />
      </Tall>
    </div>
  );
});

const FarRight = memo(function FarRight() {
  return (
    <div className="desk-col desk-far desk-far-right">
      <Piece slugs={["gauge"]} at={3} plate className="p-5" />
      <Piece slugs={["toggle"]} at={4} plate className="p-5">
        <StyleSample />
      </Piece>
      <Piece slugs={["timeline"]} at={5} plate className="p-6" />
      <Piece slugs={["rating"]} at={6} plate className="grid place-items-center p-6" />
      <Piece slugs={["code-block"]} at={7}>
        <CodeSample />
      </Piece>
      <Tall>
        <Piece slugs={["pagination"]} at={8} plate className="grid place-items-center p-4" />
        <Piece slugs={["stepper"]} at={9} plate className="p-5" />
      </Tall>
    </div>
  );
});

/**
 * The first screen: the library laid out on a desk, and three controls that set
 * its look. An AI uses them on request: every piece follows, what it changed
 * keeps its old value in orange, and one press takes the AI's part back.
 */
export function Hero() {
  const t = useTranslations("Landing.hero");
  const hero = useHeroAgent({ accent: t("desk.accent"), corners: t("desk.corners"), depth: t("desk.depth") });
  const { look, panel, travels } = hero;
  return (
    <section
      ref={panel}
      data-travels={travels ? "" : undefined}
      style={
        {
          "--next-r": `${look.corners}px`,
          "--next-depth": look.depth / 100,
          // In ink the pieces wear the page's own accent, which is white in the dark.
          ...(look.accent === INK ? null : { "--next-accent": look.accent, "--next-on": textOn(look.accent) }),
        } as CSSProperties
      }
      className="desk"
    >
      <div className="desk-grid">
        <div className="desk-head">
          <h1 className="text-[clamp(2.75rem,12vw,4rem)] leading-[1.03] font-semibold tracking-[-0.05em] whitespace-nowrap sm:text-[3.5rem]">
            {t.rich("headline", {
              line: (chunks) => <span className="block">{chunks}</span>,
              part: (chunks) => <span className="max-sm:block">{chunks}</span>,
              ai: (chunks) => <span className="text-(color:--ai-title) max-sm:block">{chunks}</span>,
            })}
          </h1>
          <p className="mx-auto mt-5 max-w-[29rem] text-lg leading-normal text-balance text-muted-foreground">{t("lede")}</p>
          <LandingButton href="/components" className="mt-7 h-11 px-6.5 text-[17px]">
            {t("browse", { count: COMPONENT_COUNT })}
            <ArrowRight aria-hidden="true" />
          </LandingButton>
        </div>
        <HeroBar hero={hero} />
        <div className="desk-col desk-controls">
          <Controls hero={hero} />
          <UnderControls />
        </div>
        <From width="64rem">
          <UnderHeadline />
        </From>
        <From width="40rem">
          <Left />
        </From>
        <From width="81.25rem">
          <FarLeft />
          <FarRight />
        </From>
      </div>
      <AgentCursor
        agent={hero.agent}
        steps={heroAllow}
        hideAfter={1500}
        // The bar already reads every step out.
        aria-hidden="true"
        // Its tag names who is at work. A control below the screen gets no cursor, and the bar says what happens to it.
        describe={(change) => {
          const control = elementOf(change.ref);
          return control && panel.current?.contains(control) && inSight(control) ? "AI" : null;
        }}
        labels={{ change: "AI", step: "AI", press: "AI", pressed: "AI" }}
        className="fader-hero-cursor"
      />
    </section>
  );
}
