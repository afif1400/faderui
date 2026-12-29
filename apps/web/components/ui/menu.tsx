"use client";

import {
  createMenuController,
  type MenuActionDetails,
  type MenuCheckedChangeDetails,
  type MenuController,
  type MenuData,
  type MenuDataItem,
  type MenuOpenChangeReason,
  type MenuValueChangeDetails,
  Menu as UiMenu,
  MenuCheckboxItem as UiMenuCheckboxItem,
  MenuContent as UiMenuContent,
  MenuContextTrigger as UiMenuContextTrigger,
  MenuGroup as UiMenuGroup,
  MenuGroupLabel as UiMenuGroupLabel,
  MenuItem as UiMenuItem,
  MenuItemIcon as UiMenuItemIcon,
  MenuItemIndicator as UiMenuItemIndicator,
  MenuRadioGroup as UiMenuRadioGroup,
  MenuRadioItem as UiMenuRadioItem,
  MenuSeparator as UiMenuSeparator,
  MenuShortcut as UiMenuShortcut,
  MenuSub as UiMenuSub,
  MenuSubContent as UiMenuSubContent,
  MenuSubTrigger as UiMenuSubTrigger,
  MenuTrigger as UiMenuTrigger,
} from "@ui-sdk/react/menu";
import { Check, ChevronRight } from "lucide-react";
import {
  Children,
  type ComponentProps,
  createContext,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
} from "react";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { mergeRefs } from "@/lib/merge-refs";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import {
  MENU_PANEL,
  type OpenChange,
  PANEL_CLASS,
  ROW_CLASS,
  useLayerBridge,
  usePanelMotion,
} from "@/lib/ui-sdk-popup";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createMenuController };
export type {
  MenuActionDetails,
  MenuCheckedChangeDetails,
  MenuController,
  MenuData,
  MenuDataItem,
  MenuOpenChangeReason,
  MenuValueChangeDetails,
};

/** Default English labels for Menu assistive announcements. */
export const menuMessages = {
  pending: "Working on action...",
};

type MenuMotionContextValue = {
  contentRef: (node: HTMLElement | null) => void;
};

const MenuMotionContext = createContext<MenuMotionContextValue | null>(null);

/** Set while a `Menu` has `items`: a `MenuContent` of the app's own reports itself here, so the data one steps aside. */
const MenuPlacedContext = createContext<(() => () => void) | null>(null);

/** Whether the app's own `MenuContent` is in sight, so the first render already leaves the data one out. */
function hasMenuContent(children: ReactNode): boolean {
  return Children.toArray(children).some(
    (child) =>
      isValidElement<{ children?: ReactNode }>(child) &&
      (child.type === MenuContent || hasMenuContent(child.props.children)),
  );
}

export type MenuProps = Omit<ComponentProps<typeof UiMenu>, "items" | "pendingAnnouncement"> & {
  /**
   * The menu as data. Draws the content and its rows for you, and runs the items' shortcuts. With a
   * `MenuContent` of your own, only the shortcuts stay: put the rows inside it yourself.
   */
  items?: MenuData;
  /**
   * What screen readers hear once an item has been pending for a second, so a slow action doesn't
   * pass in silence. Set it in the page's language. An empty string says nothing.
   * @defaultValue "Working on action..."
   */
  pendingAnnouncement?: string;
  /** Play the mechanical tick sound when an action, checkbox, or radio item activates. Default: false */
  sound?: boolean;
  /** Localized screen-reader announcement overrides. */
  labels?: Partial<typeof menuMessages>;
};

/**
 * Animated dropdown and context menu built on `@ui-sdk/react/menu`.
 * Supports trigger buttons, right-click context areas, submenus, checkboxes, radios, and shortcuts.
 */
export function Menu({
  open: controlledOpen,
  defaultOpen,
  sound = false,
  labels,
  pendingAnnouncement,
  onOpenChange,
  onAction,
  onCheckedChange,
  onValueChange,
  items,
  children,
  ...props
}: MenuProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;
  const playTick = useSound(tickSound, { enabled: sound });
  const t = useMessages("menu", menuMessages, labels);

  const panel = usePanelMotion(resolvedOpen, { panel: MENU_PANEL });
  const refuseClose = useLayerBridge(resolvedOpen, MENU_PANEL);

  const handleOpenChange = useCallback(
    (next: boolean, details: Parameters<NonNullable<MenuProps["onOpenChange"]>>[1]) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  const handleAction = useCallback(
    (value: string, details: Parameters<NonNullable<MenuProps["onAction"]>>[1]) => {
      const result = onAction?.(value, details);
      if (sound) playTick();
      return result;
    },
    [onAction, playTick, sound],
  );

  const handleCheckedChange = useCallback(
    (checked: boolean, details: Parameters<NonNullable<MenuProps["onCheckedChange"]>>[1]) => {
      onCheckedChange?.(checked, details);
      if (details.canceled) return;
      if (sound) playTick({ pitch: checked ? 1.06 : 0.92 });
    },
    [onCheckedChange, playTick, sound],
  );

  const handleValueChange = useCallback(
    (value: string, details: Parameters<NonNullable<MenuProps["onValueChange"]>>[1]) => {
      onValueChange?.(value, details);
      if (details.canceled) return;
      if (sound) playTick();
    },
    [onValueChange, playTick, sound],
  );

  // A MenuContent inside a component of the app's own only shows up once it mounts.
  const [placed, setPlaced] = useState(0);
  const place = useCallback(() => {
    setPlaced((count) => count + 1);
    return () => setPlaced((count) => count - 1);
  }, []);

  return (
    <MenuMotionContext.Provider value={{ contentRef: panel.ref }}>
      <UiMenu
        {...props}
        items={items}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        pendingAnnouncement={pendingAnnouncement ?? t("pending")}
        onOpenChange={handleOpenChange}
        onAction={handleAction}
        onCheckedChange={handleCheckedChange}
        onValueChange={handleValueChange}
      >
        <MenuPlacedContext.Provider value={items ? place : null}>
          {children}
        </MenuPlacedContext.Provider>
        {items && placed === 0 && !hasMenuContent(children) ? (
          <MenuContent>
            <MenuDataRows items={items} />
          </MenuContent>
        ) : null}
      </UiMenu>
    </MenuMotionContext.Provider>
  );
}

export type MenuTriggerProps = ComponentProps<typeof UiMenuTrigger>;

/** Button trigger that opens its associated `Menu` (adapts automatically inside a `Menubar`). */
export function MenuTrigger({ className, ...props }: MenuTriggerProps) {
  return (
    <UiMenuTrigger
      {...props}
      className={
        props.render
          ? className
          : withClasses(
              className,
              "inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 rounded-full px-4 text-sm font-medium text-foreground",
              CHIP,
              "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
              "hover:border-border-strong hover:bg-surface-2 active:scale-(--press-scale) motion-reduce:active:scale-100",
              "data-[open]:border-border-strong data-[open]:bg-surface-2",
              "in-data-[slot=menubar]:h-8 in-data-[slot=menubar]:border-transparent in-data-[slot=menubar]:bg-transparent in-data-[slot=menubar]:bg-none in-data-[slot=menubar]:px-3.5 in-data-[slot=menubar]:shadow-none",
              "in-data-[slot=menubar]:hover:border-transparent in-data-[slot=menubar]:hover:bg-surface-2 in-data-[slot=menubar]:data-[open]:border-transparent in-data-[slot=menubar]:data-[open]:bg-surface-2",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              "disabled:cursor-not-allowed disabled:opacity-45 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
            )
      }
    />
  );
}

export type MenuContextTriggerProps = ComponentProps<typeof UiMenuContextTrigger>;

/** Surface that opens its associated `Menu` on right-click, long-press, or Shift+F10. */
export function MenuContextTrigger({ className, ...props }: MenuContextTriggerProps) {
  return (
    <UiMenuContextTrigger
      {...props}
      className={withClasses(
        className,
        "select-none outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
      )}
    />
  );
}

export type MenuContentProps<Payload = unknown> = Omit<
  ComponentProps<typeof UiMenuContent<Payload>>,
  "arrowPadding" | "sideOffset"
> & {
  /**
   * Space to keep between the arrow and the menu's corners, in pixels. This menu draws no arrow, so it
   * only matters with a `MenuArrow` from `@ui-sdk/react/menu` inside.
   * @defaultValue 6
   */
  arrowPadding?: number;
  /**
   * Gap between the trigger and the menu, in pixels.
   * @defaultValue 6
   */
  sideOffset?: number;
};

/** Positioned popup panel holding menu items, groups, checkboxes, radios, and submenus. */
export function MenuContent<Payload = unknown>({
  sideOffset = 6,
  className,
  ref,
  ...props
}: MenuContentProps<Payload>) {
  const motion = useContext(MenuMotionContext);
  const place = useContext(MenuPlacedContext);
  useLayoutEffect(() => place?.(), [place]);

  return (
    <UiMenuContent<Payload>
      {...props}
      sideOffset={sideOffset}
      ref={mergeRefs(ref, motion?.contentRef)}
      className={withClasses(
        className,
        PANEL_CLASS,
        "z-50 min-w-48 bg-popover p-1.5 text-popover-foreground",
        "data-[presentation=sheet]:w-full data-[presentation=sheet]:max-w-lg data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:border-b-0",
      )}
    />
  );
}

const MENU_ROW_BASE = cn(
  ROW_CLASS,
  "relative flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-foreground outline-none",
  "in-data-[has-icons]:not-data-[has-icon]:ps-8",
  "data-[highlighted]:bg-surface-2",
  "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40",
  "[&_[data-slot=menu-shortcut]]:ml-auto [&_[data-slot=menu-shortcut]]:pl-4 [&_[data-slot=menu-shortcut]]:font-mono [&_[data-slot=menu-shortcut]]:text-[11px] [&_[data-slot=menu-shortcut]]:tracking-wide [&_[data-slot=menu-shortcut]]:text-muted-foreground",
);

export type MenuItemProps = ComponentProps<typeof UiMenuItem>;

/** Action row inside `MenuContent` or `MenuSubContent`. */
export function MenuItem({ className, ...props }: MenuItemProps) {
  return (
    <UiMenuItem
      {...props}
      data-menu-row=""
      className={withClasses(
        className,
        MENU_ROW_BASE,
        "data-[destructive]:text-destructive data-[destructive]:data-[highlighted]:bg-destructive/10",
        "data-[pending]:opacity-70",
      )}
    />
  );
}

export type MenuCheckboxItemProps = ComponentProps<typeof UiMenuCheckboxItem>;

/** Toggleable checkbox option row inside a `Menu`. */
export function MenuCheckboxItem({
  checked,
  defaultChecked,
  className,
  ...props
}: MenuCheckboxItemProps) {
  return (
    <UiMenuCheckboxItem
      {...props}
      checked={checked}
      defaultChecked={checked === undefined ? defaultChecked : undefined}
      data-menu-row=""
      className={withClasses(className, MENU_ROW_BASE, "ps-8")}
    />
  );
}

export type MenuRadioGroupProps<T extends string = string> = ComponentProps<
  typeof UiMenuRadioGroup<T>
>;

/** Group of mutually exclusive `MenuRadioItem` entries sharing one value. */
export function MenuRadioGroup<T extends string = string>({
  value,
  defaultValue,
  className,
  ...props
}: MenuRadioGroupProps<T>) {
  return (
    <UiMenuRadioGroup<T>
      {...(props as ComponentProps<typeof UiMenuRadioGroup<T>>)}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      className={withClasses(className, "flex flex-col py-0.5")}
    />
  );
}

export type MenuRadioItemProps = ComponentProps<typeof UiMenuRadioItem>;

/** Mutually exclusive radio option row inside a `MenuRadioGroup`. */
export function MenuRadioItem({ className, ...props }: MenuRadioItemProps) {
  return (
    <UiMenuRadioItem
      {...props}
      data-menu-row=""
      className={withClasses(className, MENU_ROW_BASE, "ps-8")}
    />
  );
}

export type MenuItemIndicatorProps = ComponentProps<typeof UiMenuItemIndicator> & {
  /** Visual marker shape when no custom children are provided. Default: "check" */
  variant?: "check" | "dot";
};

/** Selection indicator rendered inside `MenuCheckboxItem` or `MenuRadioItem`. */
export function MenuItemIndicator({
  variant = "check",
  className,
  children,
  ...props
}: MenuItemIndicatorProps) {
  return (
    <UiMenuItemIndicator
      {...props}
      className={withClasses(
        className,
        "pointer-events-none absolute start-2.5 inline-flex size-4 shrink-0 items-center justify-center text-fader-accent",
        "data-[unchecked]:opacity-0",
      )}
    >
      {children ??
        (variant === "dot" ? (
          <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
        ) : (
          <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
        ))}
    </UiMenuItemIndicator>
  );
}

export type MenuItemIconProps = ComponentProps<typeof UiMenuItemIcon>;

/** Decorative leading icon slot inside a menu item or submenu trigger. */
export function MenuItemIcon({ className, ...props }: MenuItemIconProps) {
  return (
    <UiMenuItemIcon
      {...props}
      className={withClasses(
        className,
        "inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4 data-[mirror]:rtl:-scale-x-100",
      )}
    />
  );
}

export type MenuGroupProps = ComponentProps<typeof UiMenuGroup>;

/** Semantic group of related menu items under an optional `MenuGroupLabel`. */
export function MenuGroup({ className, ...props }: MenuGroupProps) {
  return <UiMenuGroup {...props} className={withClasses(className, "py-0.5")} />;
}

export type MenuGroupLabelProps = ComponentProps<typeof UiMenuGroupLabel>;

/** Section heading naming a `MenuGroup` or `MenuRadioGroup`. */
export function MenuGroupLabel({ className, ...props }: MenuGroupLabelProps) {
  return (
    <UiMenuGroupLabel
      {...props}
      className={withClasses(
        className,
        "px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase",
      )}
    />
  );
}

export type MenuSeparatorProps = ComponentProps<typeof UiMenuSeparator>;

/** Visual divider between menu sections. */
export function MenuSeparator({ className, ...props }: MenuSeparatorProps) {
  return <UiMenuSeparator {...props} className={withClasses(className, "my-1 h-px bg-border")} />;
}

export type MenuShortcutProps = ComponentProps<typeof UiMenuShortcut>;

/** Platform-formatted keyboard shortcut hint aligned to the trailing edge of a menu row. */
export function MenuShortcut({ className, ...props }: MenuShortcutProps) {
  return (
    <UiMenuShortcut
      {...props}
      className={withClasses(
        className,
        "ml-auto pl-4 font-mono text-[11px] tracking-wide text-muted-foreground",
      )}
    />
  );
}

export type MenuSubProps = ComponentProps<typeof UiMenuSub>;

/** Nested submenu container coordinating its `MenuSubTrigger` and `MenuSubContent`. */
export function MenuSub({
  open: controlledOpen,
  defaultOpen,
  onOpenChange,
  children,
  ...props
}: MenuSubProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;
  const panel = usePanelMotion(resolvedOpen, { panel: MENU_PANEL });

  const handleOpenChange = useCallback(
    (next: boolean, details: Parameters<NonNullable<MenuSubProps["onOpenChange"]>>[1]) => {
      onOpenChange?.(next, details);
      if (details.canceled) return;
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel],
  );

  return (
    <MenuMotionContext.Provider value={{ contentRef: panel.ref }}>
      <UiMenuSub
        {...props}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        onOpenChange={handleOpenChange}
      >
        {children}
      </UiMenuSub>
    </MenuMotionContext.Provider>
  );
}

export type MenuSubTriggerProps = ComponentProps<typeof UiMenuSubTrigger> & {
  /** Automatically append a directional chevron icon at the trailing edge. Default: true */
  showChevron?: boolean;
};

/** Menu row that opens a nested `MenuSubContent` on hover or arrow key. */
export function MenuSubTrigger({
  showChevron = true,
  className,
  children,
  ...props
}: MenuSubTriggerProps) {
  return (
    <UiMenuSubTrigger
      {...props}
      data-menu-row=""
      className={withClasses(className, MENU_ROW_BASE, "data-[open]:bg-surface-2")}
    >
      {(state) => (
        <>
          {typeof children === "function" ? children(state) : children}
          {showChevron ? (
            <ChevronRight
              aria-hidden="true"
              className="ml-auto size-4 shrink-0 text-muted-foreground rtl:rotate-180"
            />
          ) : null}
        </>
      )}
    </UiMenuSubTrigger>
  );
}

export type MenuSubContentProps<Payload = unknown> = Omit<
  ComponentProps<typeof UiMenuSubContent<Payload>>,
  "arrowPadding" | "container" | "finalFocus" | "side" | "sideOffset"
> & {
  /**
   * Space to keep between the arrow and the menu's corners, in pixels. This menu draws no arrow, so it
   * only matters with a `MenuArrow` from `@ui-sdk/react/menu` inside.
   * @defaultValue 6
   */
  arrowPadding?: number;
  /**
   * Which side of its trigger the submenu opens on. Flips to the other side when there isn't room.
   * Without it, the submenu opens to the right, or to the left in right-to-left layouts.
   * @defaultValue "right"
   */
  side?: ComponentProps<typeof UiMenuSubContent<Payload>>["side"];
  /**
   * Gap between the submenu trigger and the submenu, in pixels.
   * @defaultValue 6
   */
  sideOffset?: number;
  /**
   * Has no effect on a submenu, which always renders inside its parent menu. Set `container` on
   * `Menu` or `MenuContent` to move both.
   */
  container?: ComponentProps<typeof UiMenuSubContent<Payload>>["container"];
  /**
   * Has no effect on a submenu: closing it returns focus to its trigger. Set `finalFocus` on
   * `MenuContent` to choose where focus goes when the whole menu closes.
   */
  finalFocus?: ComponentProps<typeof UiMenuSubContent<Payload>>["finalFocus"];
};

/** Positioned popup surface for a nested `MenuSub`. */
export function MenuSubContent<Payload = unknown>({
  sideOffset = 6,
  alignOffset = -6,
  className,
  ref,
  ...props
}: MenuSubContentProps<Payload>) {
  const motion = useContext(MenuMotionContext);

  return (
    <UiMenuSubContent<Payload>
      {...props}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      ref={mergeRefs(ref, motion?.contentRef)}
      className={withClasses(
        className,
        PANEL_CLASS,
        "z-50 min-w-44 bg-popover p-1.5 text-popover-foreground",
      )}
    />
  );
}

/** The rows of `Menu items`, drawn with the same parts an app composes by hand. */
function MenuDataRows({ items }: { items: MenuData }) {
  return items.map((entry, index) => {
    const item = typeof entry === "string" ? { value: entry, label: entry } : entry;
    switch (item.type) {
      case "separator":
        // biome-ignore lint/suspicious/noArrayIndexKey: a separator has no identity of its own
        return <MenuSeparator key={`separator-${index}`} />;
      case "group":
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: a group may have no label
          <MenuGroup key={`group-${index}`}>
            {item.label ? <MenuGroupLabel>{item.label}</MenuGroupLabel> : null}
            <MenuDataRows items={item.items} />
          </MenuGroup>
        );
      case "checkbox":
        return (
          <MenuCheckboxItem
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            checked={item.checked}
            defaultChecked={item.defaultChecked}
            closeOnSelect={item.closeOnSelect}
          >
            <MenuItemIndicator keepMounted />
            {item.label}
          </MenuCheckboxItem>
        );
      case "radio-group":
        return (
          <MenuRadioGroup
            key={item.name}
            name={item.name}
            value={item.value}
            defaultValue={item.defaultValue}
          >
            {item.label ? <MenuGroupLabel>{item.label}</MenuGroupLabel> : null}
            {item.items.map((radio) => (
              <MenuRadioItem key={radio.value} value={radio.value} disabled={radio.disabled}>
                <MenuItemIndicator variant="dot" />
                {radio.label}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        );
      case "submenu":
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: two submenus may share a label
          <MenuSub key={`submenu-${index}`}>
            <MenuSubTrigger disabled={item.disabled}>{item.label}</MenuSubTrigger>
            <MenuSubContent>
              <MenuDataRows items={item.items} />
            </MenuSubContent>
          </MenuSub>
        );
      default:
        return (
          <MenuItem
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            shortcut={item.shortcut}
            closeOnSelect={item.closeOnSelect}
            destructive={item.destructive}
          >
            {item.label}
          </MenuItem>
        );
    }
  });
}
