"use client";

import {
  createMenubarController,
  type MenubarController,
  type MenubarOrientation,
  type MenubarState,
  Menubar as UiMenubar,
} from "@ui-sdk/react/menubar";
import type { ComponentProps } from "react";
import { withClasses } from "@/lib/with-classes";

export { createMenubarController };
export type { MenubarController, MenubarOrientation, MenubarState };

export {
  createMenuController,
  Menu,
  MenuCheckboxItem,
  type MenuCheckboxItemProps,
  MenuContent,
  type MenuContentProps,
  type MenuData,
  type MenuDataItem,
  MenuGroup,
  type MenuGroupLabelProps,
  MenuGroupLabel,
  type MenuGroupProps,
  MenuItem,
  MenuItemIcon,
  type MenuItemIconProps,
  MenuItemIndicator,
  type MenuItemIndicatorProps,
  type MenuItemProps,
  type MenuProps,
  MenuRadioGroup,
  type MenuRadioGroupProps,
  MenuRadioItem,
  type MenuRadioItemProps,
  MenuSeparator,
  type MenuSeparatorProps,
  MenuShortcut,
  type MenuShortcutProps,
  MenuSub,
  MenuSubContent,
  type MenuSubContentProps,
  type MenuSubProps,
  MenuSubTrigger,
  type MenuSubTriggerProps,
  MenuTrigger,
  type MenuTriggerProps,
} from "@/components/ui/menu";

export type MenubarProps = Omit<ComponentProps<typeof UiMenubar>, "disabled"> & {
  /**
   * Stops clicks, keys and hover from opening any menu. An agent or a menu's controller can still
   * open one. Triggers stay focusable with `aria-disabled`, so the menubar keeps its tab stop and
   * stays discoverable.
   * @defaultValue false
   */
  disabled?: boolean;
};

/**
 * Desktop-style application menu bar built on `@ui-sdk/react/menubar`.
 * Connects nested `Menu` triggers into one tab stop with roving arrow-key navigation and hover handoff.
 */
export function Menubar({ className, ...props }: MenubarProps) {
  return (
    <UiMenubar
      {...props}
      className={withClasses(
        className,
        "inline-flex items-center gap-0.5 rounded-full border border-border bg-card p-1 text-card-foreground shadow-xs",
        // A tall pill would clip the first and last items, so a vertical bar uses a 24 px curve.
        "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-[orientation=vertical]:rounded-3xl",
        "data-[disabled]:opacity-50",
      )}
    />
  );
}
