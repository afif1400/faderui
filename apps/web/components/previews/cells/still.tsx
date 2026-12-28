import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * An open panel as a picture. The real one lives above the page and takes the
 * focus, so in the gallery it is drawn with the component's own surface classes.
 */
export function Still({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div aria-hidden="true" inert className={cn("flex w-full flex-col items-center", className)}>
      {children}
    </div>
  );
}

/** The surface of a popup: menu, list, popover. */
export function Popup({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "w-full rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-[0_16px_40px_-14px_rgb(0_0_0/0.24)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** One row of a list or a menu. `on` is the one the pointer or the keyboard is on. */
export function Row({ on, className, children }: { on?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm", on && "bg-surface-2", className)}>{children}</div>
  );
}

/** A form control's pill, as the select and its relatives draw it. */
export function Pill({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex h-9 w-full items-center gap-2 rounded-full border border-border bg-card px-4 text-sm shadow-xs", className)}>
      {children}
    </div>
  );
}
