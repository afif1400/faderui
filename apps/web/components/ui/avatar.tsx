"use client";

import {
  Avatar as UiAvatar,
  AvatarFallback as UiAvatarFallback,
  AvatarImage as UiAvatarImage,
} from "@ui-sdk/react/avatar";
import { User } from "lucide-react";
import { type ComponentProps, createContext, useContext } from "react";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export type {
  AvatarLoadingStatus,
  AvatarLoadingStatusChangeReason,
  AvatarState,
} from "@ui-sdk/react/avatar";

export type AvatarSize = "sm" | "md" | "lg";
export type AvatarShape = "circle" | "rounded";

const AvatarGroupSizeContext = createContext<AvatarSize | undefined>(undefined);

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-12 text-base",
};

const SHAPE_CLASSES: Record<AvatarShape, string> = {
  circle: "rounded-full",
  rounded: "rounded-xl",
};

// `fallbackDelay` is UI SDK's internal option and does nothing here: the delay is `AvatarFallback`'s.
export type AvatarProps = Omit<ComponentProps<typeof UiAvatar>, "fallbackDelay"> & {
  /** Diameter and fallback typography preset. Default: "md" */
  size?: AvatarSize;
  /** Corner geometry of the avatar frame. Default: "circle" */
  shape?: AvatarShape;
};

/**
 * Accessible user or team avatar built on `@ui-sdk/react/avatar`.
 * Renders a native image that replaces its initials or icon fallback once loaded.
 */
export function Avatar({ size, shape = "circle", className, ...props }: AvatarProps) {
  const groupSize = useContext(AvatarGroupSizeContext);
  const resolvedSize = size ?? groupSize ?? "md";

  return (
    <UiAvatar
      {...props}
      className={withClasses(
        className,
        "relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden border border-border bg-surface-2 align-middle",
        "transition-[border-color,box-shadow,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "motion-reduce:transition-none",
        SIZE_CLASSES[resolvedSize],
        SHAPE_CLASSES[shape],
      )}
    />
  );
}

export type AvatarImageProps = Omit<ComponentProps<typeof UiAvatarImage>, "children">;

/** Native image slot inside `Avatar` that stays hidden until the browser finishes loading it. */
export function AvatarImage({ className, ...props }: AvatarImageProps) {
  return (
    <UiAvatarImage
      {...props}
      className={withClasses(className, "aspect-square size-full object-cover")}
    />
  );
}

export type AvatarFallbackProps = ComponentProps<typeof UiAvatarFallback>;

/** Initials or default icon shown while `AvatarImage` is idle, loading, or failed. */
export function AvatarFallback({ className, children, ...props }: AvatarFallbackProps) {
  return (
    <UiAvatarFallback
      {...props}
      className={withClasses(
        className,
        "flex size-full select-none items-center justify-center bg-surface-2 font-medium text-foreground",
      )}
    >
      {children ?? <User aria-hidden="true" className="size-1/2 text-muted-foreground" />}
    </UiAvatarFallback>
  );
}

export type AvatarGroupProps = ComponentProps<"div"> & {
  /** Shared size applied to child `Avatar` elements unless overridden individually. Default: "md" */
  size?: AvatarSize;
};

/** Overlapping horizontal stack of `Avatar` components with ring separation and subtle hover lift. */
export function AvatarGroup({ size = "md", className, children, ...props }: AvatarGroupProps) {
  return (
    <AvatarGroupSizeContext.Provider value={size}>
      <div
        data-slot="avatar-group"
        {...props}
        className={cn(
          "inline-flex items-center -space-x-2.5",
          "[&>[data-slot=avatar]]:ring-2 [&>[data-slot=avatar]]:ring-background",
          "[&>[data-slot=avatar]]:transition-[translate,scale] [&>[data-slot=avatar]]:duration-[var(--spring-press-duration)] [&>[data-slot=avatar]]:ease-[var(--spring-press)]",
          "[&>[data-slot=avatar]:hover]:z-10 [&>[data-slot=avatar]:hover]:-translate-y-0.5",
          "motion-reduce:[&>[data-slot=avatar]]:transition-none motion-reduce:[&>[data-slot=avatar]:hover]:translate-y-0",
          className,
        )}
      >
        {children}
      </div>
    </AvatarGroupSizeContext.Provider>
  );
}
