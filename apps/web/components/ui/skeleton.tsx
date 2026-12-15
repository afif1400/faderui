"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import { EASE_IN_OUT, EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for Skeleton. */
export const skeletonMessages = {
  loading: "Loading {label}",
  loaded: "{label} loaded",
};

type SkeletonPrimitiveOptions = { loading?: boolean };

const skeletonPrimitive = definePrimitive({
  name: "skeleton",
  options: { loading: "boolean" },
  controlled: ["loading"],
  state: (options: SkeletonPrimitiveOptions) => ({ loading: Boolean(options.loading) }),
  sync: (options: SkeletonPrimitiveOptions) => ({ loading: Boolean(options.loading) }),
  api: () => ({}),
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({ loading: state.loading }),
      attrs: (state) => ({ "data-loading": state.loading ? "" : undefined }),
    }),
    // Only the part that changes is busy. The announcement sits beside it: a
    // screen reader may hold back everything inside a busy element.
    content: slot({
      attrs: (state) => ({ "aria-busy": state.loading ? "true" : "false" }),
    }),
  }),
  // The app decides when loading ends, so an agent reads it and changes nothing.
  agent: { actions: [] },
});

const { Root: SkeletonRoot, Content: SkeletonContent } = createParts(skeletonPrimitive, {
  root: "div",
  content: "div",
});

// The light crosses in the first 70% of each cycle and then rests out of sight,
// so the region is still for part of every pass. The rule travels with the
// component, as an installed copy has no page-wide reduced-motion reset.
const SHEEN_KEYFRAMES =
  "@keyframes faderui-skeleton-sheen{from{transform:translateX(-100%)}70%,to{transform:translateX(100%)}}" +
  "@media (prefers-reduced-motion: reduce){.faderui-skeleton-sheen{display:none}}";

const SHEEN_STYLE: CSSProperties = {
  // Each shape shows its own window onto one band as wide as the region, so a
  // single beam crosses every shape together. `alignSheen` sets both values; a
  // shape outside a region keeps a band of its own width.
  left: "var(--skeleton-left, 0px)",
  width: "var(--skeleton-width, 100%)",
  animation: `faderui-skeleton-sheen 2.4s cubic-bezier(${EASE_IN_OUT.join(", ")}) infinite`,
};

/** How much later the beam reaches a shape for each pixel it sits lower: the beam leans. */
const SHEEN_LEAN = 0.35;

/** Lines every shape's band up with the region, and again when the region changes size. */
function alignSheen(region: HTMLElement) {
  const align = () => {
    const box = region.getBoundingClientRect();
    if (box.width === 0) return;
    for (const shape of region.querySelectorAll<HTMLElement>("[data-skeleton-shape]")) {
      const own = shape.getBoundingClientRect();
      const lean = (own.top - box.top) * SHEEN_LEAN;
      shape.style.setProperty("--skeleton-left", `${box.left - own.left - lean}px`);
      shape.style.setProperty("--skeleton-width", `${box.width + box.height * SHEEN_LEAN}px`);
    }
  };
  align();
  if (typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(align);
  observer.observe(region);
  return () => observer.disconnect();
}

function Placeholder({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? alignSheen(ref.current) : undefined), []);
  return (
    <div ref={ref} aria-hidden="true" data-skeleton-placeholder="">
      {children}
    </div>
  );
}

export type SkeletonProps = Omit<ComponentProps<"div">, "children" | "aria-label"> & {
  /** Whether the content is still on its way. */
  loading: boolean;
  /** Name of what is loading, such as "Profile"; it names the region for screen readers and agents. */
  label: string;
  /** Placeholder shapes shown while loading, laid out like the content they stand in for. */
  placeholder: ReactNode;
  /** Real content, mounted once loading ends. */
  children?: ReactNode;
  /** Localized announcement overrides. */
  labels?: Partial<typeof skeletonMessages>;
};

/**
 * Loading region that shows placeholder shapes under one shared beam of light,
 * then hands over to the real content on a spring.
 */
export function Skeleton({
  loading,
  label,
  placeholder,
  children,
  labels,
  className,
  ...props
}: SkeletonProps) {
  const t = useMessages("skeleton", skeletonMessages, labels);
  const { reduced, panel, swap } = useMotionPresets();

  return (
    <SkeletonRoot {...props} loading={loading} aria-label={label} className={cn("w-full", className)}>
      <SkeletonContent className="relative">
        {/* `popLayout` takes the leaving shapes out of the flow, so the region
            has the content's own size from its first frame. */}
        <AnimatePresence mode="popLayout" initial={false}>
          {loading ? (
            <motion.div
              key="placeholder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
              transition={swap}
            >
              <Placeholder>{placeholder}</Placeholder>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.985 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.12, ease: EASE_OUT } }}
              transition={panel}
            >
              {children}
            </motion.div>
          )}
        </AnimatePresence>
      </SkeletonContent>
      <span role="status" className="sr-only">
        {t(loading ? "loading" : "loaded", { label })}
      </span>
    </SkeletonRoot>
  );
}

/** One placeholder shape with its window onto the region's beam of light. */
function Shape({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      aria-hidden="true"
      data-skeleton-shape=""
      className={cn("relative isolate block overflow-hidden bg-surface-3", className)}
    >
      <style href="faderui-skeleton" precedence="medium">
        {SHEEN_KEYFRAMES}
      </style>
      <span
        className="faderui-skeleton-sheen absolute inset-y-0 bg-linear-100 from-transparent from-35% via-white/75 to-transparent to-65% dark:via-white/10"
        style={SHEEN_STYLE}
      />
    </span>
  );
}

export type SkeletonLineSize = "sm" | "md" | "lg";

// The bar is the height of the letters, and the margins make up the line
// height, so a placeholder takes the same room as the text it stands in for.
const LINE_CLASSES: Record<SkeletonLineSize, string> = {
  sm: "my-1 h-2",
  md: "my-[5px] h-2.5",
  lg: "my-1.5 h-4",
};

export type SkeletonLineProps = Omit<ComponentProps<"span">, "children"> & {
  /** Line width as a CSS length or a number of pixels. Default: "100%" */
  width?: number | string;
  /** Text size it stands in for: text-xs, text-sm, or a text-lg heading. Default: "md" */
  size?: SkeletonLineSize;
};

/** Placeholder for one line of text. */
export function SkeletonLine({ width = "100%", size = "md", className, style, ...props }: SkeletonLineProps) {
  return (
    <Shape
      {...props}
      style={{ width, ...style }}
      className={cn("max-w-full rounded-full", LINE_CLASSES[size], className)}
    />
  );
}

export type SkeletonBlockProps = Omit<ComponentProps<"span">, "children"> & {
  /** Block height as a CSS length or a number of pixels. Default: 96 */
  height?: number | string;
  /** Block width as a CSS length or a number of pixels. Default: "100%" */
  width?: number | string;
};

/** Placeholder for an image, a chart, or any other rectangular area. */
export function SkeletonBlock({ height = 96, width = "100%", className, style, ...props }: SkeletonBlockProps) {
  return (
    <Shape {...props} style={{ height, width, ...style }} className={cn("max-w-full rounded-xl", className)} />
  );
}

export type SkeletonCircleProps = Omit<ComponentProps<"span">, "children"> & {
  /** Diameter in pixels. Default: 40 */
  size?: number;
};

/** Placeholder for an avatar or a round icon. */
export function SkeletonCircle({ size = 40, className, style, ...props }: SkeletonCircleProps) {
  return (
    <Shape
      {...props}
      style={{ width: size, height: size, ...style }}
      className={cn("shrink-0 rounded-full", className)}
    />
  );
}
