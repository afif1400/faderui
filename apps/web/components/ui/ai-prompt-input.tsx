"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { ArrowUp, FileCode2, FileText, Image as ImageIcon, Paperclip, Square, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, type ReactNode, useEffect, useRef } from "react";
import { useMessages } from "@/lib/i18n";
import { KEY } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { dismissSound } from "@/lib/sounds/dismiss";
import { cn } from "@/lib/utils";

/** Default English labels for `AiPromptInput`. */
export const aiPromptInputMessages = {
  formLabel: "Prompt composer",
  inputLabel: "Message prompt",
  placeholder: "Ask anything or describe a UI change…",
  submit: "Send prompt",
  stop: "Stop generation",
  attach: "Attach file",
  removeAttachment: "Remove attachment",
  shortcutHint: "Enter to send",
};

/** Visual file category rendered inside a `PromptAttachment` chip. */
export type PromptAttachmentKind = "file" | "code" | "image";

/** Attachment chip metadata rendered inside `AiPromptInput`. */
export type PromptAttachment = {
  /** Stable unique identifier for the attachment. */
  id: string;
  /** Visible file or context label. */
  name: string;
  /** Optional secondary metadata such as file size or token count. */
  meta?: string;
  /** Optional attachment kind controlling the leading file icon. */
  kind?: PromptAttachmentKind;
};

/** Lifecycle state of the prompt composer. */
export type AiPromptStatus = "idle" | "streaming";

type PromptPrimitiveOptions = {
  value?: string;
  defaultValue?: string;
  status?: AiPromptStatus;
  disabled?: boolean;
  submitOnEnter?: boolean;
  onValueChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  onStop?: () => void;
  onRemoveAttachment?: (id: string) => void;
};

const CODE_EXTENSIONS = /\.(tsx?|jsx?|mjs|cjs|css|scss|json|html|py|rs|go|sh|sql|yaml|yml)$/i;
const IMAGE_EXTENSIONS = /\.(png|jpe?g|webp|gif|svg|avif)$/i;

function inferAttachmentKind(file: PromptAttachment): PromptAttachmentKind {
  if (file.kind) return file.kind;
  if (IMAGE_EXTENSIONS.test(file.name)) return "image";
  if (CODE_EXTENSIONS.test(file.name)) return "code";
  return "file";
}

const aiPromptInputPrimitive = definePrimitive({
  name: "ai-prompt-input",
  options: {
    value: "string",
    defaultValue: "string",
    status: "string",
    disabled: "boolean",
    submitOnEnter: "boolean",
    onValueChange: "callback",
    onSubmit: "action",
    onStop: "action",
    onRemoveAttachment: "action",
  },
  controlled: ["value", "status", "disabled"],
  state: (options: PromptPrimitiveOptions) => ({
    value: options.value ?? options.defaultValue ?? "",
    status: (options.status ?? "idle") as AiPromptStatus,
    disabled: Boolean(options.disabled),
    submitOnEnter: options.submitOnEnter ?? true,
  }),
  sync: (options: PromptPrimitiveOptions) => ({
    ...(options.value !== undefined ? { value: options.value } : {}),
    status: (options.status ?? "idle") as AiPromptStatus,
    disabled: Boolean(options.disabled),
    submitOnEnter: options.submitOnEnter ?? true,
  }),
  api: (context) => {
    const setValue = (next: string) => {
      const { value: controlled, disabled, onValueChange } = context.options();
      if (disabled) {
        throw new Error("Prompt input is disabled.");
      }
      if (controlled === undefined) {
        context.store.set({ value: next });
      }
      onValueChange?.(next);
    };

    const submit = () => {
      const { value: controlled, disabled, status, onSubmit, onValueChange } = context.options();
      if (disabled) {
        throw new Error("Prompt input is disabled.");
      }
      if (status === "streaming") {
        throw new Error("Prompt input is currently streaming; stop before submitting again.");
      }
      const current = (controlled ?? context.store.get().value).trim();
      if (!current) {
        throw new Error("Prompt input is empty.");
      }
      onSubmit?.(current);
      if (controlled === undefined) {
        context.store.set({ value: "" });
      }
      onValueChange?.("");
    };

    const stop = () => {
      const { status, onStop } = context.options();
      if (status !== "streaming") {
        throw new Error("Prompt input is not streaming.");
      }
      onStop?.();
    };

    const clear = () => {
      setValue("");
    };

    const removeAttachment = (id: string) => {
      const { disabled, onRemoveAttachment } = context.options();
      if (disabled) {
        throw new Error("Prompt input is disabled.");
      }
      onRemoveAttachment?.(id);
    };

    return { setValue, submit, stop, clear, removeAttachment };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => ({
        value: state.value,
        status: state.status,
        disabled: state.disabled,
        empty: state.value.trim().length === 0,
      }),
      attrs: (state) => ({
        "data-slot": "ai-prompt-input",
        "data-status": state.status,
        "data-empty": state.value.trim().length === 0 ? "" : undefined,
        "data-disabled": state.disabled ? "" : undefined,
      }),
    }),
    input: slot({
      state: (state) => ({
        value: state.value,
        disabled: state.disabled,
      }),
      attrs: (state) => ({
        disabled: state.disabled ? "" : undefined,
        "data-slot": "ai-prompt-textarea",
      }),
      on: {
        input: (event, { api }) => {
          const target = event.target as HTMLTextAreaElement | null;
          if (!target) return;
          api.setValue(target.value);
        },
        keydown: (event, { api, store }) => {
          const keyEvent = event as KeyboardEvent;
          if (keyEvent.key !== "Enter" || keyEvent.isComposing) return;
          const modSubmit = (keyEvent.metaKey || keyEvent.ctrlKey) && !keyEvent.shiftKey;
          const plainSubmit =
            store.get().submitOnEnter && !keyEvent.shiftKey && !keyEvent.altKey;
          if (modSubmit || plainSubmit) {
            keyEvent.preventDefault();
            try {
              api.submit();
            } catch {
              // Empty or streaming prompt ignores Enter silently for interactive typing.
            }
          }
        },
      },
    }),
    action: slot({
      state: (state) => ({
        status: state.status,
        disabled: state.disabled,
        canSubmit: !state.disabled && state.status !== "streaming" && state.value.trim().length > 0,
      }),
      attrs: (state) => ({
        type: "button",
        disabled:
          state.status === "streaming"
            ? undefined
            : state.disabled || state.value.trim().length === 0
              ? ""
              : undefined,
        "data-slot": "ai-prompt-action",
      }),
      on: {
        click: (_event, { api, store }) => {
          const current = store.get();
          try {
            if (current.status === "streaming") {
              api.stop();
            } else {
              api.submit();
            }
          } catch {
            // Disabled or empty state already guards interactive clicks.
          }
        },
      },
    }),
  }),
  agent: {
    actions: ["setValue", "submit", "stop", "clear", "removeAttachment"],
  },
});

const {
  Root: PromptRoot,
  Input: PromptTextarea,
  Action: PromptAction,
} = createParts(aiPromptInputPrimitive, {
  root: "div",
  input: "textarea",
  action: "button",
});

export type AiPromptInputProps = Omit<ComponentProps<"div">, "onSubmit" | "onChange"> & {
  /** Controlled prompt text value. */
  value?: string;
  /** Initial uncontrolled prompt text. Default: "" */
  defaultValue?: string;
  /** Callback fired whenever the prompt text changes. */
  onValueChange?: (value: string) => void;
  /** Callback invoked with trimmed prompt text when submitted. */
  onSubmit?: (value: string) => void;
  /** Callback invoked when the user or agent stops an active stream. */
  onStop?: () => void;
  /** Current composer status toggling between send and stop actions. Default: "idle" */
  status?: AiPromptStatus;
  /** Attachment chips displayed seamlessly at the top of the composer. */
  attachments?: PromptAttachment[];
  /** Callback fired when an attachment chip is dismissed. */
  onRemoveAttachment?: (id: string) => void;
  /** Optional handler wired to the leading attach button when provided. */
  onAttachClick?: () => void;
  /** Optional leading toolbar content such as a model selector or tool toggles. */
  leadingToolbar?: ReactNode;
  /** Optional trailing toolbar content rendered beside the send/stop button. */
  trailingToolbar?: ReactNode;
  /** Submit when pressing Enter without Shift (Shift+Enter inserts a newline). When false, Cmd or Ctrl with Enter submits, and the "Enter to send" hint is hidden unless `labels.shortcutHint` sets its text. Default: true */
  submitOnEnter?: boolean;
  /** Disable editing, attachment removal, and submission. Default: false */
  disabled?: boolean;
  /** Maximum height of the auto-growing textarea in pixels. Default: 200 */
  maxHeight?: number;
  /** Play synthesized click and dismiss sounds on submit, stop, and chip removal. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof aiPromptInputMessages>;
};

/**
 * Auto-growing AI prompt composer with floating attachment chips, toolbar slots,
 * circular send/stop spring morph, IME-safe Enter submission, opt-in sound, and UI SDK agent actions.
 */
export function AiPromptInput({
  value,
  defaultValue = "",
  onValueChange,
  onSubmit,
  onStop,
  status = "idle",
  attachments = [],
  onRemoveAttachment,
  onAttachClick,
  leadingToolbar,
  trailingToolbar,
  submitOnEnter = true,
  disabled = false,
  maxHeight = 200,
  sound = false,
  labels,
  className,
  role = "group",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: AiPromptInputProps) {
  const t = useMessages("ai-prompt-input", aiPromptInputMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const playClick = useSound(clickSound, { enabled: sound });
  const playDismiss = useSound(dismissSound, { enabled: sound });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // The built-in hint says Enter sends, so without that only the app's own text is right.
  const shortcutHint = submitOnEnter || labels?.shortcutHint ? t("shortcutHint") : null;

  return (
    <PromptRoot
      {...props}
      role={role}
      aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : t("formLabel"))}
      aria-labelledby={ariaLabelledBy}
      value={value}
      defaultValue={defaultValue}
      status={status}
      disabled={disabled}
      submitOnEnter={submitOnEnter}
      onValueChange={onValueChange}
      onSubmit={(submitted) => {
        onSubmit?.(submitted);
        if (sound) playClick({ pitch: 1.06 });
      }}
      onStop={() => {
        onStop?.();
        if (sound) playDismiss();
      }}
      onRemoveAttachment={(id) => {
        onRemoveAttachment?.(id);
        if (sound) playClick({ pitch: 0.88 });
      }}
      className={cn(
        "group/composer flex w-full flex-col overflow-hidden rounded-2xl border border-border-strong/75 bg-card",
        "shadow-[0_1px_0_0_rgb(255_255_255/0.04)_inset,0_14px_32px_-20px_rgb(0_0_0/0.22)]",
        "dark:shadow-[0_1px_0_0_rgb(255_255_255/0.05)_inset,0_18px_40px_-20px_rgb(0_0_0/0.8)]",
        "transition-[border-color,box-shadow] duration-150 ease-[var(--ease-fader-out)]",
        "focus-within:border-foreground/30 focus-within:ring-2 focus-within:ring-ring/12",
        "data-[disabled]:opacity-55",
        className,
      )}
    >
      {(state) => (
        <PromptComposerBody
          value={state.value}
          isEmpty={state.empty}
          isStreaming={state.status === "streaming"}
          textareaRef={textareaRef}
          attachments={attachments}
          onAttachClick={onAttachClick}
          onRemoveAttachment={(id) => {
            onRemoveAttachment?.(id);
            if (sound) playClick({ pitch: 0.88 });
          }}
          leadingToolbar={leadingToolbar}
          trailingToolbar={trailingToolbar}
          shortcutHint={shortcutHint}
          disabled={disabled}
          maxHeight={maxHeight}
          reduced={reduced}
          swap={swap}
          t={t}
        />
      )}
    </PromptRoot>
  );
}

type PromptComposerBodyProps = {
  value: string;
  isEmpty: boolean;
  isStreaming: boolean;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  attachments: PromptAttachment[];
  onAttachClick?: () => void;
  onRemoveAttachment: (id: string) => void;
  leadingToolbar?: ReactNode;
  trailingToolbar?: ReactNode;
  shortcutHint: string | null;
  disabled: boolean;
  maxHeight: number;
  reduced: boolean;
  swap: ReturnType<typeof useMotionPresets>["swap"];
  t: (key: keyof typeof aiPromptInputMessages) => string;
};

function AttachmentIcon({ kind }: { kind: PromptAttachmentKind }) {
  if (kind === "code") {
    return <FileCode2 className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />;
  }
  if (kind === "image") {
    return <ImageIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />;
  }
  return <FileText className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />;
}

function PromptComposerBody({
  value,
  isEmpty,
  isStreaming,
  textareaRef,
  attachments,
  onAttachClick,
  onRemoveAttachment,
  leadingToolbar,
  trailingToolbar,
  shortcutHint,
  disabled,
  maxHeight,
  reduced,
  swap,
  t,
}: PromptComposerBodyProps) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: the height follows the text, so `value` re-runs it.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [value, maxHeight, textareaRef]);

  return (
    <div className="flex flex-col">
      <AnimatePresence initial={false}>
        {attachments.length > 0 ? (
          <motion.div
            key="attachments"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={swap}
            className="flex flex-wrap gap-1.5 px-3.5 pt-3 pb-0.5"
          >
            <AnimatePresence initial={false}>
              {attachments.map((file) => {
                const kind = inferAttachmentKind(file);
                return (
                  <motion.span
                    key={file.id}
                    layout={!reduced}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                    transition={swap}
                    className="group/chip inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2/85 py-1 pr-1 pl-2.5 text-xs text-foreground transition-colors hover:border-border-strong"
                  >
                    <AttachmentIcon kind={kind} />
                    <span className="max-w-44 truncate font-medium">{file.name}</span>
                    {file.meta ? (
                      <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                        {file.meta}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      disabled={disabled}
                      aria-label={`${t("removeAttachment")}: ${file.name}`}
                      onClick={() => onRemoveAttachment(file.id)}
                      className="relative ml-0.5 inline-flex size-4 cursor-pointer items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none any-pointer-coarse:before:absolute any-pointer-coarse:before:-inset-2"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </motion.span>
                );
              })}
            </AnimatePresence>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className={cn("px-4 pb-2", attachments.length > 0 ? "pt-2.5" : "pt-3.5")}>
        <PromptTextarea
          ref={textareaRef}
          rows={2}
          value={value}
          aria-label={t("inputLabel")}
          placeholder={t("placeholder")}
          style={{ maxHeight }}
          className="block w-full resize-none bg-transparent text-[14.5px] leading-relaxed pointer-coarse:text-base text-foreground placeholder:text-ink-3 focus:outline-none disabled:cursor-not-allowed"
        />
      </div>

      <div className="flex items-center justify-between gap-2 px-3 pt-1 pb-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          {onAttachClick ? (
            <button
              type="button"
              disabled={disabled}
              aria-label={t("attach")}
              onClick={onAttachClick}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40"
            >
              <Paperclip className="size-4" aria-hidden="true" />
            </button>
          ) : null}
          {leadingToolbar}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {trailingToolbar ??
            (!isStreaming && shortcutHint ? (
              <span className="hidden font-mono text-[11px] text-ink-3 sm:inline">
                {shortcutHint}
              </span>
            ) : null)}

          <PromptAction
            aria-label={isStreaming ? t("stop") : t("submit")}
            className={cn(
              "relative inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full",
              "transition-[background-color,color,scale,opacity,border-color] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
              "active:scale-(--press-scale) motion-reduce:active:scale-100",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              "disabled:pointer-events-none",
              isStreaming
                ? `bg-foreground text-background ring-4 ring-foreground/10 hover:opacity-90 ${KEY}`
                : isEmpty
                  ? "border border-border bg-surface-2 text-ink-3 opacity-65"
                  : `bg-fader-accent text-fader-accent-foreground hover:opacity-90 ${KEY}`,
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              {isStreaming ? (
                <motion.span
                  key="stop"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65 }}
                  transition={swap}
                  className="inline-flex items-center justify-center"
                >
                  <Square className="size-3 fill-current" aria-hidden="true" />
                </motion.span>
              ) : (
                <motion.span
                  key="send"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65 }}
                  transition={swap}
                  className="inline-flex items-center justify-center"
                >
                  <ArrowUp className="size-4 stroke-[2.25]" aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
          </PromptAction>
        </div>
      </div>
    </div>
  );
}
