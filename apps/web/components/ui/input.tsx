"use client";

import {
  Input as UiInput,
  InputClear as UiInputClear,
  InputGroup as UiInputGroup,
} from "@ui-sdk/react/input";
import { X } from "lucide-react";
import type { ComponentProps } from "react";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type InputSize = "sm" | "md" | "lg";

/** Default English labels for Input controls. */
export const inputMessages = {
  clear: "Clear input",
};

const INPUT_SIZE_CLASSES: Record<InputSize, string> = {
  sm: "h-8 px-2.5 text-xs rounded-lg",
  md: "h-9 px-3 text-sm rounded-lg",
  lg: "h-11 px-3.5 text-sm rounded-xl",
};

export interface InputProps extends Omit<ComponentProps<typeof UiInput>, "size"> {
  /** Control height and text scale. Default: "md" */
  size?: InputSize;
}

/** Text input built on `@ui-sdk/react/input` with field integration and agent operability. */
export function Input({ size = "md", className, ...props }: InputProps) {
  return (
    <UiInput
      {...props}
      className={cn(
        "w-full min-w-0 border border-border bg-card text-foreground shadow-xs outline-none",
        "placeholder:text-muted-foreground/75",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/25",
        "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-55",
        "read-only:bg-surface-2/60",
        INPUT_SIZE_CLASSES[size],
        "in-[[data-slot=input-group]]:h-full in-[[data-slot=input-group]]:border-0 in-[[data-slot=input-group]]:bg-transparent in-[[data-slot=input-group]]:px-0 in-[[data-slot=input-group]]:shadow-none in-[[data-slot=input-group]]:focus-visible:ring-0",
        className,
      )}
    />
  );
}

export interface InputGroupProps extends ComponentProps<typeof UiInputGroup> {
  /** Shared height and corner radius for the grouped input container. Default: "md" */
  size?: InputSize;
}

/** Container that frames an `Input` alongside prefix text, icons, or `InputClear`. */
export function InputGroup({ size = "md", className, ...props }: InputGroupProps) {
  return (
    <UiInputGroup
      {...props}
      className={cn(
        "flex w-full items-center gap-1.5 border border-border bg-card px-2.5 text-sm text-foreground shadow-xs",
        "transition-[border-color,box-shadow] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25",
        "has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:focus-within:ring-destructive/25",
        "has-[input:disabled]:cursor-not-allowed has-[input:disabled]:bg-surface-2 has-[input:disabled]:opacity-55",
        size === "sm" && "h-8 rounded-lg text-xs",
        size === "md" && "h-9 rounded-lg text-sm",
        size === "lg" && "h-11 rounded-xl text-sm",
        className,
      )}
    />
  );
}

export type InputClearProps = ComponentProps<typeof UiInputClear> & {
  /** Localized accessible label overrides for the clear button. */
  labels?: Partial<typeof inputMessages>;
};

/** Clear trigger rendered inside `InputGroup` whenever the input holds text. */
export function InputClear({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: InputClearProps) {
  const t = useMessages("input", inputMessages, labels);

  return (
    <UiInputClear
      {...props}
      aria-label={ariaLabel ?? t("clear")}
      className={cn(
        "inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground",
        "transition-[color,background-color,scale,opacity] duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
        className,
      )}
    >
      {children ?? <X className="size-3.5" aria-hidden="true" />}
    </UiInputClear>
  );
}
