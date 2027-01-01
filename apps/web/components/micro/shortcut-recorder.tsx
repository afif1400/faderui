"use client";

import { type ChangeDetails, createChange, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { errorSound } from "@/lib/sounds/error";
import { keyPressSound } from "@/lib/sounds/key-press";
import { cn } from "@/lib/utils";

/** Default English labels for ShortcutRecorder. */
export const shortcutRecorderMessages = {
  empty: "Record shortcut",
  listening: "Press keys",
  hint: "Esc to cancel, Tab to leave",
  recorderLabel: "Shortcut {shortcut}. Press to record a new one.",
  recorderEmptyLabel: "No shortcut. Press to record one.",
  recorderRecordingLabel: "Recording. Press the keys, Escape to cancel, Tab to leave.",
  needsModifier: "Add Ctrl, Alt, or Cmd to the key",
  conflict: "{shortcut} is already in use",
  clear: "Clear shortcut",
  announceSet: "Shortcut set to {shortcut}",
  announceCleared: "Shortcut cleared",
  keyControl: "Ctrl",
  keyAlt: "Alt",
  keyShift: "Shift",
  keyMeta: "Cmd",
  keySpace: "Space",
  keyEnter: "Enter",
  keyBackspace: "Backspace",
  keyDelete: "Delete",
  keyArrowUp: "Up",
  keyArrowDown: "Down",
  keyArrowLeft: "Left",
  keyArrowRight: "Right",
};

/** A key chord in canonical order: modifiers (Control, Alt, Shift, Meta), then one key. */
export type ShortcutChord = string[];

/** What a person just did, for the opt-in sounds. */
type ShortcutFeedback = "key" | "set" | "refused";

/** Why a chord was not accepted. */
type ShortcutIssue = { kind: "modifier" | "conflict"; chord: ShortcutChord } | null;

const MODIFIERS = ["Control", "Alt", "Shift", "Meta"] as const;
const MODIFIER_SET = new Set<string>(MODIFIERS);
const ALIASES: Record<string, string> = {
  ctrl: "Control",
  control: "Control",
  alt: "Alt",
  option: "Alt",
  opt: "Alt",
  shift: "Shift",
  meta: "Meta",
  cmd: "Meta",
  command: "Meta",
  win: "Meta",
  super: "Meta",
  space: "Space",
  " ": "Space",
  esc: "Escape",
};
const FUNCTION_KEY = /^F([1-9]|1\d|2[0-4])$/;

function tokenOf(raw: string) {
  const alias = ALIASES[raw.toLowerCase()];
  if (alias) return alias;
  if (raw.length === 1) return raw.toUpperCase();
  if (/^f\d{1,2}$/i.test(raw)) return raw.toUpperCase();
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/** Canonical chord from text like "cmd+shift+k" or a list of keys. */
function parseChord(input: string | readonly string[]): ShortcutChord {
  const split = (text: string) => (text === "+" ? ["+"] : text.split("+").map((part) => part.trim() || "+"));
  const parts = typeof input === "string" ? split(input) : input.flatMap(split);
  const tokens = parts.filter(Boolean).map(tokenOf);
  const mods = MODIFIERS.filter((mod) => tokens.includes(mod));
  const keys = tokens.filter((token) => !MODIFIER_SET.has(token));
  return [...mods, ...keys];
}

const chordId = (chord: readonly string[]) => chord.join("+");

/** The key a keydown names, steady across layouts and Alt symbols. */
function keyFromEvent(event: KeyboardEvent) {
  if (/^Key[A-Z]$/.test(event.code)) return event.code.slice(3);
  if (/^Digit\d$/.test(event.code)) return event.code.slice(5);
  if (event.key === " " || event.code === "Space") return "Space";
  return tokenOf(event.key);
}

function modifiersOf(event: KeyboardEvent): ShortcutChord {
  return MODIFIERS.filter((mod) =>
    mod === "Control" ? event.ctrlKey : mod === "Alt" ? event.altKey : mod === "Shift" ? event.shiftKey : event.metaKey,
  );
}

type RecorderPrimitiveOptions = {
  value?: ShortcutChord;
  defaultValue?: ShortcutChord;
  conflicts?: readonly string[];
  disabled?: boolean;
  onValueChange?: (value: ShortcutChord, details: ChangeDetails<"keyboard" | "clear-press" | "input">) => void;
  onFeedback?: (feedback: ShortcutFeedback) => void;
};

const shortcutRecorderPrimitive = definePrimitive({
  name: "shortcut-recorder",
  options: {
    value: "value",
    defaultValue: "value",
    conflicts: "value",
    disabled: "boolean",
    onValueChange: "callback",
    onFeedback: "callback",
  },
  controlled: ["value", "disabled"],
  state: (options: RecorderPrimitiveOptions) => ({
    value: (options.value ?? options.defaultValue ?? []) as ShortcutChord,
    recording: false,
    draft: [] as ShortcutChord,
    issue: null as ShortcutIssue,
    disabled: Boolean(options.disabled),
  }),
  sync: (options: RecorderPrimitiveOptions) => ({
    disabled: Boolean(options.disabled),
    ...(options.value !== undefined ? { value: options.value } : {}),
  }),
  api: (context) => {
    const change = createChange(context);
    let committedAt = 0;
    let releaseKeys: (() => void) | undefined;
    context.onDestroy(() => releaseKeys?.());

    // The rules every chord meets, from the keyboard or an agent: one key
    // plus Ctrl, Alt or Meta (a function key may stand alone), and not one
    // the app already uses.
    const check = (chord: ShortcutChord): ShortcutIssue => {
      const keys = chord.filter((token) => !MODIFIER_SET.has(token));
      const key = keys[0];
      const strong = chord.some((token) => token === "Control" || token === "Alt" || token === "Meta");
      if (keys.length !== 1 || !key || (!strong && !FUNCTION_KEY.test(key))) return { kind: "modifier", chord };
      const taken = new Set((context.options().conflicts ?? []).map((entry) => chordId(parseChord(entry))));
      if (taken.has(chordId(chord))) return { kind: "conflict", chord };
      return null;
    };

    const assertEnabled = () => {
      if (context.options().disabled) throw new Error("Shortcut recorder is disabled.");
    };

    const endRecording = () => {
      releaseKeys?.();
      releaseKeys = undefined;
      context.store.set({ recording: false, draft: [], issue: null });
    };

    const accept = (chord: ShortcutChord, reason: "keyboard" | "input", event?: Event) => {
      change("value", chord, { reason, event });
      endRecording();
    };

    const stopRecording = () => {
      if (context.store.get().recording) endRecording();
    };

    const keydown = (event: KeyboardEvent) => {
      if (!context.store.get().recording) return;
      // Tab and Shift+Tab leave the field as usual; recording just ends.
      if (event.key === "Tab") {
        stopRecording();
        return;
      }
      // The field owns every other key while it records, so a chord the app
      // already listens for (such as Cmd+K) is captured here and not run.
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === "Escape") {
        stopRecording();
        return;
      }
      const { onFeedback } = context.options();
      if (!event.repeat) onFeedback?.("key");
      const mods = modifiersOf(event);
      if (MODIFIER_SET.has(event.key)) {
        context.store.set({ draft: mods, issue: null });
        return;
      }
      if (event.repeat) return;
      const chord = parseChord([...mods, keyFromEvent(event)]);
      const issue = check(chord);
      if (issue) {
        context.store.set({ draft: chord, issue });
        onFeedback?.("refused");
        return;
      }
      committedAt = Date.now();
      accept(chord, "keyboard", event);
      onFeedback?.("set");
    };

    // Recording listens at the window in the capture phase, the first stop
    // for every key, so page-level shortcut listeners never see the chord.
    const startRecording = () => {
      releaseKeys?.();
      window.addEventListener("keydown", keydown, true);
      releaseKeys = () => window.removeEventListener("keydown", keydown, true);
      context.store.set({ recording: true, draft: [], issue: null });
    };

    return {
      /** Sets the shortcut from text like "Ctrl+Shift+K" or a list of keys. */
      setValue: (input: string | string[]) => {
        assertEnabled();
        if (typeof input !== "string" && !Array.isArray(input)) {
          throw new Error('Shortcut recorder takes a chord like "Ctrl+Shift+K".');
        }
        const chord = parseChord(input);
        const issue = check(chord);
        if (issue?.kind === "modifier") {
          throw new Error(
            `"${chordId(chord)}" is not a shortcut: use one key with Ctrl, Alt or Meta, like "Ctrl+K".`,
          );
        }
        if (issue?.kind === "conflict") {
          context.store.set({ issue });
          throw new Error(`${chordId(chord)} is already in use. Choose another shortcut.`);
        }
        accept(chord, "input");
        return chord;
      },
      /** Removes the shortcut. */
      clear: (event?: Event) => {
        assertEnabled();
        if (context.store.get().value.length === 0) throw new Error("There is no shortcut to clear.");
        change("value", [], { reason: event ? "clear-press" : "input", event });
        context.store.set({ issue: null });
        return true;
      },
      toggleRecording: (event?: Event) => {
        if (context.options().disabled) return;
        // A key that completed a chord can also click the button; skip that click.
        if (event instanceof MouseEvent && event.detail === 0 && Date.now() - committedAt < 400) return;
        if (context.store.get().recording) stopRecording();
        else startRecording();
      },
      stopRecording,
      keyup: (event: KeyboardEvent) => {
        if (!context.store.get().recording || !MODIFIER_SET.has(event.key)) return;
        if (context.store.get().issue) return;
        context.store.set({ draft: modifiersOf(event) });
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({
        value: state.value,
        recording: state.recording,
        draft: state.draft,
        issue: state.issue,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        "data-recording": state.recording ? "" : undefined,
        "data-issue": state.issue?.kind,
        "data-disabled": state.disabled ? "" : undefined,
        "data-shortcut-root": "",
      }),
    }),
    recorder: slot({
      state: (state) => ({ recording: state.recording }),
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.disabled ? "true" : undefined,
        "data-recording": state.recording ? "" : undefined,
        "data-shortcut-recorder": "",
      }),
      press: ({ api }, event) => api.toggleRecording(event),
      on: {
        keyup: (event, { api }) => api.keyup(event as KeyboardEvent),
        blur: (_event, { api }) => api.stopRecording(),
      },
    }),
    clear: slot({
      attrs: (state) => ({
        type: "button",
        // Stays mounted and focusable when empty, so focus never falls to the page.
        "aria-disabled": state.disabled || state.value.length === 0 ? "true" : undefined,
      }),
      press: ({ api, store, el }, event) => {
        const { disabled, value } = store.get();
        if (disabled || value.length === 0) return;
        api.clear(event);
        el?.closest("[data-shortcut-root]")?.querySelector<HTMLElement>("[data-shortcut-recorder]")?.focus();
      },
    }),
  }),
  agent: {
    actions: ["setValue", "clear"],
  },
});

const {
  Root: RecorderRoot,
  Recorder: RecorderButton,
  Clear: RecorderClear,
} = createParts(shortcutRecorderPrimitive, {
  root: "div",
  recorder: "button",
  clear: "button",
});

export type ShortcutRecorderProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue" | "children"> & {
  /** Visible label that also names the group; pass `aria-label` instead when there is none. */
  label?: ReactNode;
  /** Controlled chord, such as ["Control", "Shift", "K"]. */
  value?: ShortcutChord;
  /** Initial uncontrolled chord. Default: [] */
  defaultValue?: ShortcutChord;
  /** Chords already taken, as text like "Meta+K"; recording one shows the conflict state. */
  conflicts?: readonly string[];
  /** Refuses recording, clearing, and agent changes while keeping focus. Default: false */
  disabled?: boolean;
  /** Play key taps while recording, a confirm on save, and an error on a refused chord. Default: false */
  sound?: boolean;
  /** Callback fired with the new chord and its change details. */
  onValueChange?: (value: ShortcutChord, details: ChangeDetails<"keyboard" | "clear-press" | "input">) => void;
  /** Localized visible, accessible, and key name overrides. */
  labels?: Partial<typeof shortcutRecorderMessages>;
};

/**
 * Key-chord capture field with animated monochrome keycaps, a clear button,
 * a conflict state, and keyboard-safe recording that Tab always leaves.
 */
export function ShortcutRecorder({
  label,
  value,
  defaultValue,
  conflicts,
  disabled = false,
  sound = false,
  onValueChange,
  labels,
  className,
  ...props
}: ShortcutRecorderProps) {
  const t = useMessages("shortcut-recorder", shortcutRecorderMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const hoverCapable = useHoverCapable();
  const labelId = useId();
  const hintId = useId();
  const [announcement, setAnnouncement] = useState("");
  const playKey = useSound(keyPressSound, { enabled: sound });
  const playConfirm = useSound(confirmSound, { enabled: sound });
  const playError = useSound(errorSound, { enabled: sound });

  const keyName = (token: string) => {
    const key = `key${token}` as keyof typeof shortcutRecorderMessages;
    return key in shortcutRecorderMessages ? t(key) : token;
  };
  const spoken = (chord: readonly string[]) => chord.map(keyName).join(" + ");
  const announce = (chord: readonly string[]) =>
    setAnnouncement(chord.length ? t("announceSet", { shortcut: spoken(chord) }) : t("announceCleared"));

  // A controlled value changes only when the app takes the new chord, so it is
  // announced once the prop has changed and not when the chord is asked for.
  const askedRef = useRef(false);
  const heldRef = useRef(value && chordId(value));
  useEffect(() => {
    const held = value && chordId(value);
    if (held === heldRef.current) return;
    heldRef.current = held;
    if (value && askedRef.current) announce(value);
    askedRef.current = false;
  });

  const caps = (chord: readonly string[], muted: boolean) => (
    <AnimatePresence mode="popLayout" initial={false}>
      {chord.map((token) => (
        <motion.kbd
          key={token}
          layout={!reduced}
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7, y: 2 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
          transition={swap}
          className={cn(
            "inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-b-2 px-1.5 font-sans text-xs font-medium",
            muted ? "border-border text-muted-foreground" : "border-border-strong bg-surface-2 text-foreground",
          )}
        >
          {keyName(token)}
        </motion.kbd>
      ))}
    </AnimatePresence>
  );

  return (
    <RecorderRoot
      {...props}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      conflicts={conflicts}
      disabled={disabled}
      aria-labelledby={label ? labelId : props["aria-labelledby"]}
      onValueChange={(next, details) => {
        askedRef.current = value !== undefined;
        onValueChange?.(next, details);
        if (value === undefined && !details.canceled) announce(next);
      }}
      onFeedback={(feedback) => {
        if (!sound) return;
        // A tap for each key while recording, before the chord settles.
        if (feedback === "key") playKey({ volume: 0.6 });
        else if (feedback === "set") playConfirm();
        else playError();
      }}
      className={cn("flex w-full max-w-72 flex-col gap-1.5 text-sm", className)}
    >
      {(state) => {
        const shown = state.recording ? state.draft : state.value;
        const issueText =
          state.issue?.kind === "conflict"
            ? t("conflict", { shortcut: spoken(state.issue.chord) })
            : state.issue?.kind === "modifier"
              ? t("needsModifier")
              : "";
        const recorderName = state.recording
          ? t("recorderRecordingLabel")
          : state.value.length
            ? t("recorderLabel", { shortcut: spoken(state.value) })
            : t("recorderEmptyLabel");
        return (
          <>
            {label ? (
              <span id={labelId} className="font-medium text-foreground">
                {label}
              </span>
            ) : null}
            <div className="flex items-start gap-1.5">
              <RecorderButton
                aria-label={recorderName}
                aria-describedby={hintId}
                className={cn(
                  // Grows when a long chord wraps in a narrow field, so no keycap
                  // is cut. Because it can wrap it is always 16 px, not a pill: a
                  // pill would cut keycaps on a second line, and changing shape
                  // while keys arrive would make the field jump.
                  "relative inline-flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-2xl border border-border bg-card py-[5px] text-left shadow-xs",
                  // Text starts 16 px in to clear the curve; keycaps sit nearer,
                  // like chips in a tray.
                  shown.length ? "px-2.5" : "pr-2.5 pl-4",
                  // On touch screens the hit area keeps the 40 px it had
                  // before the field moved to the 36 px scale.
                  "any-pointer-coarse:before:absolute any-pointer-coarse:before:inset-x-0 any-pointer-coarse:before:-inset-y-0.75",
                  "transition-[background-color,border-color,box-shadow] duration-150",
                  "data-[recording]:bg-surface-2",
                  // A refused chord owns the border: the recording and hover
                  // borders are more specific and would hide it.
                  state.issue
                    ? "border-destructive/70"
                    : cn(hoverCapable && "hover:border-border-strong", "data-[recording]:border-foreground/60"),
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  "aria-disabled:cursor-not-allowed aria-disabled:opacity-45",
                )}
              >
                {shown.length ? (
                  <span aria-hidden="true" className="flex min-w-0 flex-wrap items-center gap-1 overflow-hidden">
                    {caps(shown, state.recording && !state.issue)}
                  </span>
                ) : (
                  <span aria-hidden="true" className="truncate text-muted-foreground">
                    {state.recording ? t("listening") : t("empty")}
                  </span>
                )}
                {state.recording ? (
                  <span
                    aria-hidden="true"
                    className="ml-auto size-1.5 shrink-0 animate-pulse rounded-full bg-foreground motion-reduce:animate-none"
                  />
                ) : null}
              </RecorderButton>
              <RecorderClear
                aria-label={t("clear")}
                className={cn(
                  "relative inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
                  CHIP,
                  // On touch screens the hit area keeps the 40 px it had.
                  "any-pointer-coarse:before:absolute any-pointer-coarse:before:-inset-0.75",
                  "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                  hoverCapable && "hover:bg-surface-2 hover:text-foreground",
                  "active:scale-(--press-scale) motion-reduce:active:scale-100",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  "aria-disabled:cursor-default aria-disabled:opacity-45 aria-disabled:active:scale-100",
                )}
              >
                <X className="size-4" aria-hidden="true" />
              </RecorderClear>
            </div>
            <p
              id={hintId}
              className={cn(
                "min-h-4 text-xs",
                state.issue ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {issueText || (state.recording ? t("hint") : "")}
            </p>
            <span className="sr-only" aria-live="polite" data-shortcut-status="">
              {issueText || announcement}
            </span>
          </>
        );
      }}
    </RecorderRoot>
  );
}
