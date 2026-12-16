"use client";

import {
  createResizableController,
  Resizable as UiResizable,
  ResizableHandle as UiResizableHandle,
  ResizablePanel as UiResizablePanel,
  type ResizableSize,
  type ResizableStorage,
} from "@ui-sdk/react/resizable";
import { GripHorizontal, GripVertical } from "lucide-react";
import { type ComponentProps, createContext, useContext } from "react";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createResizableController };
export type { ResizableSize, ResizableStorage };

/** Default English accessible labels for `Resizable` split handles. */
export const resizableMessages = {
  handle: "Resize panels",
};

type ResizableContextValue = {
  nested: boolean;
  labels?: Partial<typeof resizableMessages>;
};

const ResizableContext = createContext<ResizableContextValue>({
  nested: false,
});

export type ResizableProps = ComponentProps<typeof UiResizable> & {
  /** Render an outer rounded card border around the split group. Defaults to true at top level and false when nested. */
  framed?: boolean;
  /** Localized accessible label overrides shared with descendant `ResizableHandle` elements. */
  labels?: Partial<typeof resizableMessages>;
};

/**
 * Horizontal or vertical split pane container built on `@ui-sdk/react/resizable`.
 * Supports pointer drag, touch hit areas, keyboard stepping, collapsible panes, and persistence.
 */
export function Resizable({
  framed,
  labels,
  layout,
  defaultLayout,
  className,
  ...props
}: ResizableProps) {
  const parent = useContext(ResizableContext);
  const isFramed = framed ?? !parent.nested;

  return (
    <ResizableContext.Provider value={{ nested: true, labels: labels ?? parent.labels }}>
      <UiResizable
        {...props}
        layout={layout}
        defaultLayout={layout === undefined ? defaultLayout : undefined}
        className={withClasses(
          className,
          "flex size-full overflow-hidden",
          isFramed && "rounded-xl border border-border bg-card",
        )}
      />
    </ResizableContext.Provider>
  );
}

export type ResizablePanelProps = ComponentProps<typeof UiResizablePanel>;

/** Individual resizable pane inside a `Resizable` group. */
export function ResizablePanel({ className, ...props }: ResizablePanelProps) {
  return (
    <UiResizablePanel
      {...props}
      className={withClasses(className, "min-h-0 min-w-0 overflow-hidden")}
    />
  );
}

export type ResizableHandleProps = ComponentProps<typeof UiResizableHandle> & {
  /** Show a tactile grip badge centered on the resize divider. Default: false */
  withHandle?: boolean;
  /** Localized accessible label overrides for this resize handle. */
  labels?: Partial<typeof resizableMessages>;
};

/** Interactive draggable and keyboard-steppable splitter between two `ResizablePanel` siblings. */
export function ResizableHandle({
  withHandle = false,
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: ResizableHandleProps) {
  const parent = useContext(ResizableContext);
  const t = useMessages("resizable", resizableMessages, labels ?? parent.labels);
  const resolvedAriaLabel = ariaLabelledBy ? ariaLabel : (ariaLabel ?? t("handle"));

  return (
    <UiResizableHandle
      {...props}
      aria-label={resolvedAriaLabel}
      aria-labelledby={ariaLabelledBy}
      className={withClasses(
        className,
        "group/handle relative flex shrink-0 items-center justify-center bg-border outline-none",
        "transition-colors duration-150 ease-[var(--ease-fader-out)]",
        "data-[orientation=horizontal]:h-full data-[orientation=horizontal]:w-px",
        "data-[orientation=vertical]:h-px data-[orientation=vertical]:w-full",
        "data-[hovering]:bg-fader-accent/70 data-[dragging]:bg-fader-accent",
        "focus-visible:z-10 focus-visible:bg-fader-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[disabled]:data-[hovering]:bg-border",
      )}
    >
      {(state) =>
        children !== undefined ? (
          typeof children === "function" ? (
            children(state)
          ) : (
            children
          )
        ) : withHandle ? (
          <span
            aria-hidden="true"
            className={cn(
              "z-10 flex items-center justify-center rounded-full border border-border-strong bg-card text-muted-foreground shadow-xs",
              "transition-[border-color,color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
              "group-data-[hovering]/handle:border-fader-accent/70 group-data-[hovering]/handle:text-foreground",
              "group-data-[dragging]/handle:scale-105 group-data-[dragging]/handle:border-fader-accent group-data-[dragging]/handle:bg-fader-accent group-data-[dragging]/handle:text-fader-accent-foreground",
              "motion-reduce:transition-none motion-reduce:group-data-[dragging]/handle:scale-100",
              state.orientation === "vertical" ? "h-3.5 w-7" : "h-7 w-3.5",
            )}
          >
            {state.orientation === "vertical" ? (
              <GripHorizontal className="size-3" />
            ) : (
              <GripVertical className="size-3" />
            )}
          </span>
        ) : null
      }
    </UiResizableHandle>
  );
}
