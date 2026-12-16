"use client";

import {
  Field as UiField,
  FieldControl as UiFieldControl,
  FieldDescription as UiFieldDescription,
  FieldError as UiFieldError,
  FieldGroup as UiFieldGroup,
  FieldLabel as UiFieldLabel,
  FieldLegend as UiFieldLegend,
  FieldSet as UiFieldSet,
} from "@ui-sdk/react/field";
import type { ComponentProps } from "react";
import { withClasses } from "@/lib/with-classes";

export type FieldLayout = "vertical" | "horizontal" | "card";

export interface FieldProps extends ComponentProps<typeof UiField> {
  /** Arrangement of label, control, and helper copy. Default: "vertical" */
  layout?: FieldLayout;
}

/** Form field wrapper connecting a control with its label, description, and validation errors. */
export function Field({ layout = "vertical", className, ...props }: FieldProps) {
  return (
    <UiField
      {...props}
      className={withClasses(
        className,
        "group/field flex w-full",
        layout === "vertical" && "flex-col gap-1.5",
        layout === "horizontal" && "flex-row items-center justify-between gap-4",
        layout === "card" &&
          "flex-row items-center justify-between gap-4 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-border-strong has-[[data-checked]]:border-fader-accent/60 has-[[data-checked]]:bg-surface-2/40",
        "data-[disabled]:opacity-60",
      )}
    />
  );
}

export type FieldLabelProps = ComponentProps<typeof UiFieldLabel> & {
  /** Show a visual required marker beside the label text. Default: false */
  required?: boolean;
};

/** Accessible label wired automatically to the field's control. */
export function FieldLabel({
  required = false,
  className,
  children,
  ...props
}: FieldLabelProps) {
  return (
    <UiFieldLabel
      {...props}
      className={withClasses(
        className,
        "inline-flex select-none items-center gap-1 text-sm font-medium leading-5 text-foreground",
        "group-data-[disabled]/field:cursor-not-allowed",
      )}
    >
      {(state) => (
        <>
          {typeof children === "function" ? children(state) : children}
          {required ? (
            <span aria-hidden="true" className="text-fader-accent">
              *
            </span>
          ) : null}
        </>
      )}
    </UiFieldLabel>
  );
}

export interface FieldDescriptionProps extends ComponentProps<typeof UiFieldDescription> {}

/** Supporting helper copy linked to the control through `aria-describedby`. */
export function FieldDescription({ className, ...props }: FieldDescriptionProps) {
  return (
    <UiFieldDescription
      {...props}
      className={withClasses(className, "text-xs leading-relaxed text-muted-foreground")}
    />
  );
}

export interface FieldErrorProps extends ComponentProps<typeof UiFieldError> {}

/** Validation message rendered when its constraint matches or `Field` is invalid. */
export function FieldError({ className, ...props }: FieldErrorProps) {
  return (
    <UiFieldError
      {...props}
      className={withClasses(
        className,
        "text-xs font-medium leading-relaxed text-destructive",
        "transition-[opacity,translate] duration-150 ease-[var(--ease-fader-out)]",
        "data-starting-style:opacity-0 data-starting-style:[translate:0_-4px]",
        "data-ending-style:opacity-0 motion-reduce:[translate:0_0]!",
      )}
    />
  );
}

export interface FieldControlProps extends ComponentProps<typeof UiFieldControl> {}

/** Escape-hatch control adapter for native inputs not covered by a dedicated UI SDK primitive. */
export function FieldControl({ className, ...props }: FieldControlProps) {
  return (
    <UiFieldControl
      {...props}
      className={withClasses(
        className,
        "h-9 w-full rounded-full border border-border bg-card px-4 text-sm text-foreground outline-none",
        "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
      )}
    />
  );
}

export interface FieldSetProps extends ComponentProps<typeof UiFieldSet> {}

/** Semantic fieldset grouping related `Field` elements under a shared legend. */
export function FieldSet({ className, ...props }: FieldSetProps) {
  return (
    <UiFieldSet
      {...props}
      className={withClasses(className, "flex w-full flex-col gap-3 border-0 p-0")}
    />
  );
}

export interface FieldLegendProps extends ComponentProps<typeof UiFieldLegend> {}

/** Accessible heading for a `FieldSet`. */
export function FieldLegend({ className, ...props }: FieldLegendProps) {
  return (
    <UiFieldLegend
      {...props}
      className={withClasses(className, "text-sm font-semibold tracking-tight text-foreground")}
    />
  );
}

export interface FieldGroupProps extends ComponentProps<typeof UiFieldGroup> {}

/** Layout stack grouping multiple `Field` controls inside a `FieldSet`. */
export function FieldGroup({ className, ...props }: FieldGroupProps) {
  return <UiFieldGroup {...props} className={withClasses(className, "flex flex-col gap-3")} />;
}
