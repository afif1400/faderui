"use client";

import {
  createTokenInputController,
  defaultCodec,
  fromText,
  type TextEditorAdapter,
  type TextRange,
  type Token,
  type TokenCodec,
  type TokenDeletion,
  type TokenInputController,
  type TokenInputEditorState,
  type TokenInputSubmitDetails,
  type TokenInputTokenState,
  type TokenInputValue,
  type TokenInputValueChangeDetails,
  type TokenInputValueChangeReason,
  type TokenInsert,
  toLabel,
  toText,
  TokenInput as UiTokenInput,
  TokenInputEditor as UiTokenInputEditor,
  TokenInputToken as UiTokenInputToken,
  TokenInputTokenRemove as UiTokenInputTokenRemove,
  type UndoStackOptions,
} from "@ui-sdk/react/token-input";
import { X } from "lucide-react";
import { type ComponentProps, useCallback, useRef } from "react";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { withClasses } from "@/lib/with-classes";

export { createTokenInputController, defaultCodec, fromText, toLabel, toText };
export type {
  TextEditorAdapter,
  TextRange,
  Token,
  TokenCodec,
  TokenDeletion,
  TokenInputController,
  TokenInputEditorState,
  TokenInputSubmitDetails,
  TokenInputTokenState,
  TokenInputValue,
  TokenInputValueChangeDetails,
  TokenInputValueChangeReason,
  TokenInsert,
  UndoStackOptions,
};

export type TokenInputSize = "sm" | "md" | "lg";

/** Default English labels for TokenInput controls. */
export const tokenInputMessages = {
  remove: "Remove token",
};

// One line of text or tokens fills the shared control scale exactly (32 / 36 / 44 px):
// border + vertical padding + a 24px line, tall enough for a 22px token chip.
// The editor wraps onto more lines, so it is never a pill: it is always rounded-2xl, which
// is a full pill at sm on one line and close to one at md. The side padding matches Input so
// the text lines up in a form.
const EDITOR_SIZE_CLASSES: Record<TokenInputSize, string> = {
  sm: "min-h-8 rounded-2xl px-3.5 py-0.75 text-xs leading-6",
  md: "min-h-9 rounded-2xl px-4 py-1.25 text-sm leading-6",
  lg: "min-h-11 rounded-2xl px-5 py-2.25 text-sm leading-6",
};

function countTokens(value: TokenInputValue | undefined): number {
  return value?.filter((part) => typeof part !== "string").length ?? 0;
}

export type TokenInputProps = ComponentProps<typeof UiTokenInput> & {
  /** Play the mechanical tick sound when tokens are inserted or removed. Default: false */
  sound?: boolean;
};

/**
 * Rich text input mixing editable text with atomic tokens, built on `@ui-sdk/react/token-input`.
 * Pairs directly with `TriggerMenu` for `@mention`, file, and `/command` suggestions.
 */
export function TokenInput({
  sound = false,
  value,
  defaultValue,
  onValueChange,
  ...props
}: TokenInputProps) {
  const playTick = useSound(tickSound, { enabled: sound });

  // UI SDK reports the tokens a change removed but not the ones it added, so compare the counts.
  const uncontrolledCount = useRef(countTokens(defaultValue));

  const handleValueChange = useCallback<
    NonNullable<TokenInputProps["onValueChange"]>
  >(
    (next, details) => {
      onValueChange?.(next, details);
      if (details.canceled) return;
      const before = value === undefined ? uncontrolledCount.current : countTokens(value);
      const after = countTokens(next);
      uncontrolledCount.current = after;
      const inserted = after > before - details.removed.length;
      if (sound && (inserted || details.removed.length > 0)) playTick();
    },
    [onValueChange, playTick, sound, value],
  );

  return (
    <UiTokenInput
      {...props}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      onValueChange={handleValueChange}
    />
  );
}

export type TokenInputEditorProps = ComponentProps<typeof UiTokenInputEditor> & {
  /** Padding and minimum height preset for the editable surface. Default: "md" */
  size?: TokenInputSize;
};

/** Editable surface holding inline text and token chips. */
export function TokenInputEditor({
  size = "md",
  className,
  ...props
}: TokenInputEditorProps) {
  return (
    <UiTokenInputEditor
      {...props}
      className={withClasses(
        className,
        "w-full min-w-0 border border-border bg-card pointer-coarse:text-base text-foreground shadow-xs outline-none",
        "whitespace-pre-wrap break-words",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/25",
        "data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-2 data-[disabled]:opacity-55",
        "data-[readonly]:bg-surface-2/60",
        "data-[empty]:before:pointer-events-none data-[empty]:before:text-muted-foreground/75 data-[empty]:before:content-[attr(aria-placeholder)]",
        "[&_[data-slot=token-input-host]]:mx-0.5 [&_[data-slot=token-input-host]]:inline-flex [&_[data-slot=token-input-host]]:align-baseline",
        EDITOR_SIZE_CLASSES[size],
      )}
    />
  );
}

export type TokenInputTokenProps = ComponentProps<typeof UiTokenInputToken>;

/** Styled chip rendered inside `TokenInput`'s `renderToken` callback. */
export function TokenInputToken({ className, ...props }: TokenInputTokenProps) {
  return (
    <UiTokenInputToken
      {...props}
      className={withClasses(
        className,
        "inline-flex select-none items-center gap-1 rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs font-medium leading-4 text-foreground",
        // A trailing remove circle sits concentric with the token's rounded end.
        "has-[>[data-slot=token-input-token-remove]:last-child]:pe-0.5",
        "transition-[border-color,background-color,box-shadow,opacity] duration-150 ease-[var(--ease-fader-out)]",
        "data-[selected]:border-ring data-[selected]:bg-fader-accent/15 data-[selected]:ring-2 data-[selected]:ring-ring/25",
        "data-[pending]:animate-pulse data-[pending]:opacity-75 motion-reduce:data-[pending]:animate-none",
        "data-[unresolved]:border-warning data-[unresolved]:bg-warning/15",
        "data-[disabled]:opacity-55",
      )}
    />
  );
}

export type TokenInputTokenRemoveProps = ComponentProps<
  typeof UiTokenInputTokenRemove
> & {
  /** Localized tooltip overrides for the token remove button. */
  labels?: Partial<typeof tokenInputMessages>;
};

/** Pointer remove control inside `TokenInputToken` that deletes the token and keeps focus in the editor. */
export function TokenInputTokenRemove({
  labels,
  className,
  children,
  title,
  ...props
}: TokenInputTokenRemoveProps) {
  const t = useMessages("token-input", tokenInputMessages, labels);

  return (
    <UiTokenInputTokenRemove
      {...props}
      title={title ?? t("remove")}
      className={withClasses(
        className,
        "inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
        "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-3 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[readonly]:pointer-events-none data-[readonly]:opacity-40",
      )}
    >
      {children ?? <X className="size-3" aria-hidden="true" />}
    </UiTokenInputTokenRemove>
  );
}
