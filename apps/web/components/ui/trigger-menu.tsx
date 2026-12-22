"use client";

import {
  createTriggerMenuController,
  type EditorChange,
  type EditorReplaceOptions,
  type ListFilter,
  type ListItem,
  type ListSeparator,
  type TextEditorAdapter,
  type TextRange,
  type TextRect,
  textFieldAdapter,
  type Token,
  type TokenInsert,
  type TriggerAfter,
  type TriggerArgument,
  type TriggerBoundary,
  type TriggerDefinition,
  type TriggerItemsLoader,
  type TriggerMatch,
  type TriggerMenuController,
  type TriggerMenuData,
  type TriggerMenuDataGroup,
  type TriggerMenuDataItem,
  type TriggerMenuDismissReason,
  type TriggerMenuEmptyState,
  type TriggerMenuHintState,
  type TriggerMenuInputState,
  type TriggerMenuItemState,
  type TriggerMenuOpenChangeReason,
  type TriggerMenuQueryChangeReason,
  type TriggerMenuSelectDetails,
  type TriggerMenuStatusState,
  TriggerMenu as UiTriggerMenu,
  TriggerMenuContent as UiTriggerMenuContent,
  TriggerMenuEmpty as UiTriggerMenuEmpty,
  TriggerMenuGroup as UiTriggerMenuGroup,
  TriggerMenuGroupLabel as UiTriggerMenuGroupLabel,
  TriggerMenuHint as UiTriggerMenuHint,
  TriggerMenuInput as UiTriggerMenuInput,
  TriggerMenuItem as UiTriggerMenuItem,
  TriggerMenuItemIcon as UiTriggerMenuItemIcon,
  TriggerMenuList as UiTriggerMenuList,
  TriggerMenuSeparator as UiTriggerMenuSeparator,
  TriggerMenuStatus as UiTriggerMenuStatus,
} from "@ui-sdk/react/trigger-menu";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";
import { useMessages } from "@/lib/i18n";
import { mergeRefs } from "@/lib/merge-refs";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import {
  type OpenChange,
  PANEL_CLASS,
  ROW_CLASS,
  useLayerBridge,
  usePanelMotion,
} from "@/lib/ui-sdk-popup";
import { withClasses } from "@/lib/with-classes";

export { createTriggerMenuController, textFieldAdapter };
export type {
  EditorChange,
  EditorReplaceOptions,
  ListFilter,
  ListItem,
  ListSeparator,
  TextEditorAdapter,
  TextRange,
  TextRect,
  Token,
  TokenInsert,
  TriggerAfter,
  TriggerArgument,
  TriggerBoundary,
  TriggerDefinition,
  TriggerItemsLoader,
  TriggerMatch,
  TriggerMenuController,
  TriggerMenuData,
  TriggerMenuDataGroup,
  TriggerMenuDataItem,
  TriggerMenuDismissReason,
  TriggerMenuEmptyState,
  TriggerMenuHintState,
  TriggerMenuInputState,
  TriggerMenuItemState,
  TriggerMenuOpenChangeReason,
  TriggerMenuQueryChangeReason,
  TriggerMenuSelectDetails,
  TriggerMenuStatusState,
};

const TRIGGER_MENU_PANEL = '[data-slot="trigger-menu-content"]';

/** Default English messages for TriggerMenu assistive announcements. */
export const triggerMenuMessages = {
  pending: "Working on selection...",
};

type TriggerMenuMotionContextValue = {
  contentRef: (node: HTMLElement | null) => void;
};

const TriggerMenuMotionContext =
  createContext<TriggerMenuMotionContextValue | null>(null);

export type TriggerMenuProps<T = string> = ComponentProps<
  typeof UiTriggerMenu<T>
> & {
  /** Whether the menu is open. To control it, start at `false` and set it from `onOpenChange`. It shows only while there's a match, and a constant `true` never shows it. */
  open?: boolean;
  /** Play the mechanical tick sound when a suggestion is chosen. Default: false */
  sound?: boolean;
  /** Localized screen-reader announcement overrides. */
  labels?: Partial<typeof triggerMenuMessages>;
};

/**
 * Caret-anchored suggestion popup built on `@ui-sdk/react/trigger-menu`.
 * Opens when typing triggers like `@`, `/`, or `#` inside `TriggerMenuInput` or `TokenInput`.
 */
export function TriggerMenu<T = string>({
  open: controlledOpen,
  sound = false,
  labels,
  pendingAnnouncement,
  onOpenChange,
  onSelect,
  children,
  ...props
}: TriggerMenuProps<T>) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;
  const playTick = useSound(tickSound, { enabled: sound });
  const t = useMessages("trigger-menu", triggerMenuMessages, labels);

  const panel = usePanelMotion(resolvedOpen, { panel: TRIGGER_MENU_PANEL });
  const refuseClose = useLayerBridge(resolvedOpen, TRIGGER_MENU_PANEL);

  const handleOpenChange = useCallback(
    (
      next: boolean,
      details: Parameters<NonNullable<TriggerMenuProps<T>["onOpenChange"]>>[1],
    ) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  const handleSelect = useCallback(
    (
      value: T,
      details: Parameters<NonNullable<TriggerMenuProps<T>["onSelect"]>>[1],
    ) => {
      if (sound) playTick();
      return onSelect?.(value, details);
    },
    [onSelect, playTick, sound],
  );

  return (
    <TriggerMenuMotionContext.Provider value={{ contentRef: panel.ref }}>
      <UiTriggerMenu<T>
        {...(props as ComponentProps<typeof UiTriggerMenu<T>>)}
        open={controlledOpen}
        pendingAnnouncement={pendingAnnouncement ?? t("pending")}
        onOpenChange={handleOpenChange}
        onSelect={handleSelect}
      >
        {children}
      </UiTriggerMenu>
    </TriggerMenuMotionContext.Provider>
  );
}

export type TriggerMenuInputProps = ComponentProps<typeof UiTriggerMenuInput>;

/** Text field wired to `TriggerMenu`, rendering a `<textarea>` by default or an `<input>` via `render`. */
export function TriggerMenuInput({
  className,
  ...props
}: TriggerMenuInputProps) {
  return (
    <UiTriggerMenuInput
      {...props}
      className={withClasses(
        className,
        "min-h-20 w-full min-w-0 resize-y rounded-2xl border border-border bg-card px-3 py-2 text-sm leading-5 pointer-coarse:text-base pointer-coarse:leading-6 text-foreground shadow-xs outline-none",
        "placeholder:text-muted-foreground/75",
        "transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/25",
        "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-55",
      )}
    />
  );
}

export type TriggerMenuContentProps = Omit<
  ComponentProps<typeof UiTriggerMenuContent>,
  "sideOffset"
> & {
  /**
   * Gap between the line of text and the list, in pixels.
   * @defaultValue 6
   */
  sideOffset?: number;
};

/** Animated popup surface anchored at the caret holding `TriggerMenuList` and `TriggerMenuEmpty`. */
export function TriggerMenuContent({
  className,
  sideOffset = 6,
  ref,
  children,
  ...props
}: TriggerMenuContentProps) {
  const motion = useContext(TriggerMenuMotionContext);

  return (
    <UiTriggerMenuContent
      {...props}
      sideOffset={sideOffset}
      ref={mergeRefs(ref, motion?.contentRef)}
      className={withClasses(
        className,
        PANEL_CLASS,
        "z-50 min-w-52 bg-popover p-1.5 text-popover-foreground",
      )}
    >
      {children ?? <TriggerMenuList />}
    </UiTriggerMenuContent>
  );
}

function renderStyledItems(items: TriggerMenuData<unknown>): ReactNode {
  let separatorCount = 0;
  let groupCount = 0;

  return items.map((entry) => {
    if (typeof entry === "string") {
      return (
        <TriggerMenuItem key={entry} value={entry} label={entry}>
          {entry}
        </TriggerMenuItem>
      );
    }
    if ("type" in entry && entry.type === "separator") {
      separatorCount += 1;
      return <TriggerMenuSeparator key={`sep-${separatorCount}`} />;
    }
    if ("type" in entry && entry.type === "group") {
      groupCount += 1;
      return (
        <TriggerMenuGroup key={`group-${entry.label ?? groupCount}`}>
          {entry.label ? (
            <TriggerMenuGroupLabel>{entry.label}</TriggerMenuGroupLabel>
          ) : null}
          {renderStyledItems(entry.items)}
        </TriggerMenuGroup>
      );
    }
    const item = entry as TriggerMenuDataItem<unknown>;
    return (
      <TriggerMenuItem
        key={String(item.value)}
        value={item.value}
        label={item.label}
        disabled={item.disabled}
        keywords={item.keywords}
      >
        {item.label}
      </TriggerMenuItem>
    );
  });
}

export type TriggerMenuListProps = ComponentProps<typeof UiTriggerMenuList>;

/** Listbox inside `TriggerMenuContent`. Renders current trigger items automatically when empty. */
export function TriggerMenuList({
  className,
  children,
  ...props
}: TriggerMenuListProps) {
  return (
    <UiTriggerMenuList
      {...props}
      className={withClasses(
        className,
        "flex flex-col outline-none transition-opacity duration-150 ease-[var(--ease-fader-out)] aria-busy:opacity-60",
      )}
    >
      {children ?? ((state) => renderStyledItems(state.items))}
    </UiTriggerMenuList>
  );
}

export type TriggerMenuItemProps<T = string> = ComponentProps<
  typeof UiTriggerMenuItem<T>
>;

/** Selectable suggestion row inside `TriggerMenuList`. */
export function TriggerMenuItem<T = string>({
  className,
  ...props
}: TriggerMenuItemProps<T>) {
  return (
    <UiTriggerMenuItem<T>
      {...props}
      data-menu-row=""
      className={withClasses(
        className,
        ROW_CLASS,
        "relative flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-foreground outline-none",
        "in-data-[has-icons]:not-data-[has-icon]:ps-8",
        "data-[highlighted]:bg-surface-2",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
      )}
    />
  );
}

export type TriggerMenuItemIconProps = ComponentProps<
  typeof UiTriggerMenuItemIcon
>;

/** Decorative icon slot inside `TriggerMenuItem`, excluded from filtering and screen readers. */
export function TriggerMenuItemIcon({
  className,
  ...props
}: TriggerMenuItemIconProps) {
  return (
    <UiTriggerMenuItemIcon
      {...props}
      className={withClasses(
        className,
        "inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4",
      )}
    />
  );
}

export type TriggerMenuGroupProps = ComponentProps<typeof UiTriggerMenuGroup>;

/** Groups related `TriggerMenuItem` rows under an optional `TriggerMenuGroupLabel`. */
export function TriggerMenuGroup({
  className,
  ...props
}: TriggerMenuGroupProps) {
  return <UiTriggerMenuGroup {...props} className={withClasses(className, "py-0.5")} />;
}

export type TriggerMenuGroupLabelProps = ComponentProps<
  typeof UiTriggerMenuGroupLabel
>;

/** Heading label for a `TriggerMenuGroup`. */
export function TriggerMenuGroupLabel({
  className,
  ...props
}: TriggerMenuGroupLabelProps) {
  return (
    <UiTriggerMenuGroupLabel
      {...props}
      className={withClasses(
        className,
        "px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase",
      )}
    />
  );
}

export type TriggerMenuSeparatorProps = ComponentProps<
  typeof UiTriggerMenuSeparator
>;

/** Visual divider separating suggestion groups. */
export function TriggerMenuSeparator({
  className,
  ...props
}: TriggerMenuSeparatorProps) {
  return (
    <UiTriggerMenuSeparator
      {...props}
      className={withClasses(className, "my-1 h-px bg-border")}
    />
  );
}

export type TriggerMenuEmptyProps = ComponentProps<typeof UiTriggerMenuEmpty>;

/** Empty state displayed inside `TriggerMenuContent` when no items match the query. */
export function TriggerMenuEmpty({
  className,
  ...props
}: TriggerMenuEmptyProps) {
  return (
    <UiTriggerMenuEmpty
      {...props}
      className={withClasses(
        className,
        "px-2.5 py-3 text-center text-xs text-muted-foreground empty:h-0 empty:overflow-hidden empty:p-0",
      )}
    />
  );
}

export type TriggerMenuStatusProps = ComponentProps<
  typeof UiTriggerMenuStatus
> & {
  /** Visually hide the live status while keeping screen-reader announcements active. Default: false */
  visuallyHidden?: boolean;
};

/** Polite live region announcing match counts and loading status. */
export function TriggerMenuStatus({
  visuallyHidden = false,
  className,
  ...props
}: TriggerMenuStatusProps) {
  return (
    <UiTriggerMenuStatus
      {...props}
      className={withClasses(
        className,
        visuallyHidden
          ? "sr-only"
          : "px-2.5 py-1 text-xs text-muted-foreground empty:h-0 empty:overflow-hidden empty:p-0",
      )}
    />
  );
}

export type TriggerMenuHintProps = ComponentProps<typeof UiTriggerMenuHint>;

/** Caret-anchored ghost text hinting remaining command arguments. */
export function TriggerMenuHint({ className, ...props }: TriggerMenuHintProps) {
  return (
    <UiTriggerMenuHint
      {...props}
      className={withClasses(
        className,
        "pointer-events-none select-none text-muted-foreground/60",
      )}
    />
  );
}
