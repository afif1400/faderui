"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Check, Pencil, X } from "lucide-react";
import { motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useMessages } from "@/lib/i18n";
import { CHIP, KEY } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { dismissSound } from "@/lib/sounds/dismiss";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** Default English labels for `InlineEdit`. */
export const inlineEditMessages = {
  editLabel: "Edit value",
  inputLabel: "Edit text",
  placeholder: "Click to edit…",
  confirm: "Save edit",
  cancel: "Cancel edit",
  emptyFallback: "Untitled",
};

/** Typographic scale preset for `InlineEdit`. */
export type InlineEditSize = "sm" | "md" | "lg";

type InlineEditPrimitiveOptions = {
  value: string;
  draft: string;
  editing: boolean;
  allowEmpty: boolean;
  disabled: boolean;
  onStartEdit?: () => void;
  onDraftChange?: (next: string) => void;
  onCommit?: (next: string) => void;
  onCancel?: () => void;
};

const inlineEditPrimitive = definePrimitive({
  name: "inline-edit",
  options: {
    value: "string",
    draft: "string",
    editing: "boolean",
    allowEmpty: "boolean",
    disabled: "boolean",
    onStartEdit: "action",
    onDraftChange: "callback",
    onCommit: "action",
    onCancel: "action",
  },
  controlled: ["value", "draft", "editing", "disabled"],
  state: (options: InlineEditPrimitiveOptions) => ({
    value: options.value,
    draft: options.draft,
    editing: Boolean(options.editing),
    disabled: Boolean(options.disabled),
  }),
  sync: (options: InlineEditPrimitiveOptions) => ({
    value: options.value,
    draft: options.draft,
    editing: Boolean(options.editing),
    disabled: Boolean(options.disabled),
  }),
  api: (context) => {
    const edit = () => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Inline edit is disabled.");
      }
      context.store.set({ editing: true, draft: opts.value });
      opts.onStartEdit?.();
    };

    const setDraft = (next: string) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Inline edit is disabled.");
      }
      const text = String(next ?? "");
      context.store.set({ editing: true, draft: text });
      if (!opts.editing) opts.onStartEdit?.();
      opts.onDraftChange?.(text);
    };

    const commit = () => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Inline edit is disabled.");
      }
      const candidate = opts.editing ? opts.draft : opts.value;
      const trimmed = candidate.trim();
      if (!opts.allowEmpty && trimmed.length === 0) {
        throw new Error("Inline edit value cannot be empty.");
      }
      const finalValue = opts.allowEmpty ? candidate : trimmed;
      context.store.set({ value: finalValue, draft: finalValue, editing: false });
      opts.onCommit?.(finalValue);
    };

    const cancel = () => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Inline edit is disabled.");
      }
      context.store.set({ draft: opts.value, editing: false });
      opts.onCancel?.();
    };

    const setValue = (next: string) => {
      const opts = context.options();
      if (opts.disabled) {
        throw new Error("Inline edit is disabled.");
      }
      const raw = String(next ?? "");
      const trimmed = raw.trim();
      if (!opts.allowEmpty && trimmed.length === 0) {
        throw new Error("Inline edit value cannot be empty.");
      }
      const finalValue = opts.allowEmpty ? raw : trimmed;
      context.store.set({ value: finalValue, draft: finalValue, editing: false });
      opts.onCommit?.(finalValue);
    };

    return { edit, setDraft, commit, cancel, setValue };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        value: state.value,
        draft: state.draft,
        editing: state.editing,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        "data-slot": "inline-edit",
        "data-editing": state.editing ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
  }),
  agent: {
    actions: ["edit", "setDraft", "commit", "cancel", "setValue"],
  },
});

const { Root: InlineEditRoot } = createParts(inlineEditPrimitive, {
  root: "div",
});

export type InlineEditProps = Omit<
  ComponentProps<"div">,
  "children" | "defaultValue" | "onChange"
> & {
  /** Controlled committed text value. */
  value?: string;
  /** Initial uncontrolled text value. Default: "" */
  defaultValue?: string;
  /** Callback fired whenever a new value is committed. */
  onValueChange?: (value: string) => void;
  /** Callback fired when an edit session commits (Enter, Save button, blur, or agent). */
  onCommit?: (value: string) => void;
  /** Callback fired when an edit session ends without a new value: Escape, the Cancel button, saving blank text while `allowEmpty` is off, or leaving the input while `submitOnBlur` is off. */
  onCancel?: () => void;
  /** Typographic size preset matching headings (`"lg"`) or body fields (`"md"`, `"sm"`). Default: "md" */
  size?: InlineEditSize;
  /** Placeholder text shown inside the input or when the value is empty. */
  placeholder?: string;
  /** Select the existing text automatically when entering edit mode. Default: true */
  selectOnEdit?: boolean;
  /** Commit pending changes when the input loses focus. When off, leaving the input discards the draft and calls `onCancel`. Default: true */
  submitOnBlur?: boolean;
  /** Allow committing an empty or whitespace-only string. When off, saving blank text restores the last value and calls `onCancel`. Default: false */
  allowEmpty?: boolean;
  /** Render explicit Save and Cancel icon buttons beside the active input. Default: true */
  showActions?: boolean;
  /** Disable entering edit mode and modifying the value. Default: false */
  disabled?: boolean;
  /** Play synthesized Web Audio sounds: a tick when editing starts, confirm on commit, and dismiss on cancel. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof inlineEditMessages>;
};

const SIZE_TEXT: Record<InlineEditSize, string> = {
  sm: "text-[13px] pointer-coarse:text-base font-medium leading-snug",
  md: "text-sm pointer-coarse:text-base font-medium leading-snug",
  lg: "text-lg font-semibold tracking-[-0.02em] leading-tight sm:text-xl",
};

// Display button, input, and action buttons share the control scale (32 / 36 / 44 px) so
// the swap between display and editor keeps one height. All three are pills.
const SIZE_HEIGHT: Record<InlineEditSize, string> = {
  sm: "min-h-8 rounded-full",
  md: "min-h-9 rounded-full",
  lg: "min-h-11 rounded-full",
};

// The input's text and the display's text start at the same place, clear of the pill's curve.
const SIZE_INPUT_PADDING: Record<InlineEditSize, string> = {
  sm: "px-3.5",
  md: "px-4",
  lg: "px-5",
};

// The display ends with the 24 px pencil circle, set concentric with the pill's rounded end.
const SIZE_DISPLAY_PADDING: Record<InlineEditSize, string> = {
  sm: "ps-3.5 pe-0.75",
  md: "ps-4 pe-1.25",
  lg: "ps-5 pe-2.25",
};

const SIZE_ACTION: Record<InlineEditSize, string> = {
  sm: "size-8 rounded-full",
  md: "size-9 rounded-full",
  lg: "size-11 rounded-full",
};

/**
 * Click-to-edit heading or field that morphs seamlessly into an input.
 * Pressing Enter commits the change, Escape cancels immediately, and opt-in
 * `confirm` / `dismiss` Web Audio sounds reinforce each outcome.
 */
export function InlineEdit({
  value,
  defaultValue = "",
  onValueChange,
  onCommit,
  onCancel,
  size = "md",
  placeholder,
  selectOnEdit = true,
  submitOnBlur = true,
  allowEmpty = false,
  showActions = true,
  disabled = false,
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: InlineEditProps) {
  const t = useMessages("inline-edit", inlineEditMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const playConfirm = useSound(confirmSound, { enabled: sound });
  const playDismiss = useSound(dismissSound, { enabled: sound });
  const playTick = useSound(tickSound, { enabled: sound });

  const [internalValue, setInternalValue] = useState(defaultValue);
  const committedValue = value !== undefined ? value : internalValue;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(committedValue);

  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const skipNextBlurRef = useRef(false);

  useEffect(() => {
    if (!editing) {
      setDraft(committedValue);
    }
  }, [committedValue, editing]);

  useEffect(() => {
    if (!editing) return;
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    if (selectOnEdit) {
      input.select();
    }
  }, [editing, selectOnEdit]);

  const startEditing = () => {
    if (disabled) return;
    // Removing a focused input does not fire blur in every browser, so a skip
    // left over from the last Enter or Escape must not swallow this session's blur.
    skipNextBlurRef.current = false;
    setDraft(committedValue);
    setEditing(true);
    if (sound) playTick({ pitch: 1.04 });
  };

  const restoreFocusToTrigger = () => {
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  };

  const handleCommit = (candidate: string, returnFocus = false) => {
    const trimmed = candidate.trim();
    if (!allowEmpty && trimmed.length === 0) {
      setDraft(committedValue);
      setEditing(false);
      onCancel?.();
      if (sound) playDismiss();
      if (returnFocus) restoreFocusToTrigger();
      return;
    }
    const nextValue = allowEmpty ? candidate : trimmed;
    const changed = nextValue !== committedValue;
    if (value === undefined) setInternalValue(nextValue);
    setDraft(nextValue);
    setEditing(false);
    if (changed) {
      onValueChange?.(nextValue);
    }
    onCommit?.(nextValue);
    if (sound) playConfirm();
    if (returnFocus) restoreFocusToTrigger();
  };

  const handleCancel = (returnFocus = false) => {
    setDraft(committedValue);
    setEditing(false);
    onCancel?.();
    if (sound) playDismiss();
    if (returnFocus) restoreFocusToTrigger();
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && event.target === inputRef.current) {
      event.preventDefault();
      skipNextBlurRef.current = true;
      handleCommit(draft, true);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      skipNextBlurRef.current = true;
      handleCancel(true);
    }
  };

  const resolvedLabel = ariaLabel ?? t("editLabel");
  const resolvedPlaceholder = placeholder ?? t("placeholder");

  return (
    <InlineEditRoot
      {...props}
      role="group"
      aria-label={resolvedLabel}
      value={committedValue}
      draft={draft}
      editing={editing}
      allowEmpty={allowEmpty}
      disabled={disabled}
      onStartEdit={startEditing}
      onDraftChange={setDraft}
      onCommit={(next) => handleCommit(next, false)}
      onCancel={() => handleCancel(false)}
      className={cn("relative flex w-full max-w-full items-center data-[disabled]:opacity-55", className)}
    >
      {editing ? (
        <motion.div
          key="editor"
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={swap}
          onKeyDown={handleKeyDown}
          onBlur={(event) => {
            // Tab from the input to Save or Cancel stays inside the editor.
            if (event.currentTarget.contains(event.relatedTarget)) return;
            if (skipNextBlurRef.current) {
              skipNextBlurRef.current = false;
              return;
            }
            if (submitOnBlur) {
              handleCommit(draft, false);
            } else {
              handleCancel(false);
            }
          }}
          className="flex w-full items-center gap-1.5"
        >
          <input
            ref={inputRef}
            type="text"
            disabled={disabled}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-label={ariaLabel ?? t("inputLabel")}
            placeholder={resolvedPlaceholder}
            className={cn(
              "w-full min-w-0 flex-1 border border-foreground/35 bg-card py-1.5 text-foreground placeholder:text-ink-3 outline-none",
              "ring-2 ring-ring/15 transition-[border-color,box-shadow] duration-150",
              SIZE_TEXT[size],
              SIZE_HEIGHT[size],
              SIZE_INPUT_PADDING[size],
            )}
          />

          {showActions ? (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={disabled}
                aria-label={t("confirm")}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  skipNextBlurRef.current = true;
                  handleCommit(draft, true);
                }}
                className={cn(
                  "inline-flex cursor-pointer items-center justify-center bg-fader-accent text-fader-accent-foreground",
                  KEY,
                  SIZE_ACTION[size],
                  "transition-[opacity,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                  "hover:opacity-90 active:scale-(--press-scale) motion-reduce:active:scale-100",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                )}
              >
                <Check className="size-3.5 stroke-[2.5]" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={disabled}
                aria-label={t("cancel")}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  skipNextBlurRef.current = true;
                  handleCancel(true);
                }}
                className={cn(
                  "inline-flex cursor-pointer items-center justify-center text-muted-foreground",
                  CHIP,
                  SIZE_ACTION[size],
                  "transition-[background-color,color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
                  "hover:border-border-strong hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                )}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </motion.div>
      ) : (
        <motion.button
          key="display"
          ref={triggerRef}
          type="button"
          disabled={disabled}
          initial={reduced ? { opacity: 0.75 } : { opacity: 0.6, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={swap}
          aria-label={`${resolvedLabel}: ${committedValue || t("emptyFallback")}`}
          onClick={startEditing}
          // The before: layer extends the tap area 3px above and below, keeping the 38px
          // sm and md tap height the button had before it moved onto the control scale.
          className={cn(
            "group/inline relative flex w-full min-w-0 cursor-pointer items-center justify-between gap-2.5 border border-transparent py-0.5 text-left",
            "before:absolute before:inset-x-0 before:-inset-y-0.75",
            "transition-[background-color,border-color,color] duration-150 ease-[var(--ease-fader-out)]",
            "hover:border-border hover:bg-surface-2/65 focus-visible:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            "disabled:cursor-not-allowed disabled:hover:border-transparent disabled:hover:bg-transparent",
            SIZE_TEXT[size],
            SIZE_HEIGHT[size],
            SIZE_DISPLAY_PADDING[size],
            committedValue ? "text-foreground" : "text-ink-3",
          )}
        >
          <span className="min-w-0 flex-1 truncate">
            {committedValue || resolvedPlaceholder}
          </span>
          <span
            aria-hidden="true"
            className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-ink-3 transition-colors group-hover/inline:bg-card group-hover/inline:text-foreground"
          >
            <Pencil className="size-3.5" />
          </span>
        </motion.button>
      )}
    </InlineEditRoot>
  );
}
