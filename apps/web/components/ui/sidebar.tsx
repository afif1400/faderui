"use client";

import { type ChangeDetails, createChange, createController, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { useShortcut, useShortcutHint } from "@ui-sdk/react/shortcuts";
import { ChevronRight, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { AnimatePresence, animate, LayoutGroup, type MotionValue, motion, useMotionValue, useTransform } from "motion/react";
import {
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { Drawer, DrawerBackdrop, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/ui/tooltip";
import { EASE_DRAWER, EASE_OUT, SPRING_GLIDE } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { mergeRefs } from "@/lib/merge-refs";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

export const sidebarMessages = {
  label: "Main",
  collapse: "Collapse sidebar",
  expand: "Expand sidebar",
  openMenu: "Open navigation",
  closeMenu: "Close navigation",
};

export type SidebarItem = {
  /** Unique id, used as the sidebar's `value` when this item is active. */
  id: string;
  /** Text of the row, its tooltip in the rail, and how an agent names it. */
  label: string;
  /** Where the item goes. Without one the item is a button that only makes itself active. */
  href?: string;
  /** Icon shown in the rail. Without one, the first letter of the label is shown. */
  icon?: ReactNode;
  /** A number shown at the end of the row, and as a dot on the icon in the rail. */
  count?: number;
  /** Shown dimmed; people and agents cannot go to it. */
  disabled?: boolean;
  /** Nested items; the row becomes a toggle that shows or hides them. */
  items?: readonly SidebarItem[];
};

export type SidebarSection = {
  /** Unique id of the section. */
  id: string;
  /** Heading above the section's items. */
  title?: string;
  /** The section's items, top to bottom. */
  items: readonly SidebarItem[];
};

/** "full" shows labels, "rail" shows icons only, "drawer" is the small-screen sheet. */
export type SidebarLayout = "full" | "rail" | "drawer";
export type SidebarToggleReason = "trigger-press" | "shortcut" | "agent" | "item-press" | "escape-key" | "outside-press" | "swipe" | (string & {});

/** Props `renderLink` receives: spread them onto the router's link, which must forward its ref. */
export type SidebarLinkProps = ComponentProps<"a"> & { href: string; item: SidebarItem };

type Described = { label: string; count?: number; disabled?: true; expanded?: boolean; items?: Described[] };

type SidebarPrimitiveOptions = {
  value?: string | null;
  tree?: readonly SidebarSection[];
  expanded?: readonly string[];
  collapsed?: boolean;
  layout?: SidebarLayout;
  open?: boolean;
  /** Presses an item's own element, so a link navigates the way the app's router expects. */
  pressItem?: (id: string) => void;
  controller?: unknown;
  onValueChange?: (value: string, details: ChangeDetails<"item-press">) => void;
  onCollapsedChange?: (collapsed: boolean, details: ChangeDetails<SidebarToggleReason>) => void;
  onOpenChange?: (open: boolean, details: ChangeDetails<SidebarToggleReason>) => void;
};

function walk(items: readonly SidebarItem[], visit: (item: SidebarItem, parents: SidebarItem[]) => void, parents: SidebarItem[] = []) {
  for (const item of items) {
    visit(item, parents);
    if (item.items?.length) walk(item.items, visit, [...parents, item]);
  }
}

function findItem(tree: readonly SidebarSection[], wanted: string | null | undefined) {
  if (wanted == null) return null;
  const key = String(wanted).trim().toLowerCase();
  let found: { item: SidebarItem; parents: SidebarItem[] } | null = null;
  for (const section of tree) {
    walk(section.items, (item, parents) => {
      if (!found && (item.id === wanted || item.label.toLowerCase() === key)) found = { item, parents };
    });
  }
  return found as { item: SidebarItem; parents: SidebarItem[] } | null;
}

function describe(items: readonly SidebarItem[], expanded: ReadonlySet<string>): Described[] {
  return items.map((item) => ({
    label: item.label,
    ...(item.count !== undefined ? { count: item.count } : {}),
    ...(item.disabled ? { disabled: true as const } : {}),
    ...(item.items?.length ? { expanded: expanded.has(item.id), items: describe(item.items, expanded) } : {}),
  }));
}

const read = (options: SidebarPrimitiveOptions) => {
  const tree = options.tree ?? [];
  const expanded = new Set(options.expanded ?? []);
  return {
    value: options.value ?? null,
    active: findItem(tree, options.value)?.item.label ?? null,
    collapsed: Boolean(options.collapsed),
    layout: options.layout ?? "full",
    open: Boolean(options.open),
    sections: tree.map((section) => ({
      ...(section.title ? { title: section.title } : {}),
      items: describe(section.items, expanded),
    })),
  };
};

/** How long an agent's go waits for the app to make the item active, ms. */
const GO_MS = 1500;

const truthy = (value: unknown) => value === true || value === "true";

type SidebarApi = {
  select: (id: string, event?: Event) => boolean;
  setCollapsed: (collapsed: boolean, reason?: SidebarToggleReason, event?: Event) => boolean;
  setOpen: (open: boolean, reason?: SidebarToggleReason, event?: Event) => boolean;
};

const sidebarPrimitive = definePrimitive({
  name: "sidebar",
  options: {
    value: "value",
    tree: "value",
    expanded: "value",
    collapsed: "boolean",
    layout: "string",
    open: "boolean",
    pressItem: "callback",
    controller: "value",
    onValueChange: "callback",
    onCollapsedChange: "callback",
    onOpenChange: "callback",
  },
  // The component always passes these, so the agent reads what is on screen.
  controlled: ["value", "active", "collapsed", "layout", "open", "sections"],
  // `pending` tells the agent bridge to wait while a go is still on its way.
  state: (options: SidebarPrimitiveOptions) => ({ ...read(options), pending: false }),
  sync: read,
  api: (context) => {
    const change = createChange(context);
    const waits = new Set<() => void>();
    context.onDestroy(() => {
      for (const stop of waits) stop();
    });

    const api = {
      /** Makes an item active, as a person pressing it does. */
      select: (id: string, event?: Event) => change("value", id, { reason: "item-press", event }),
      /** Collapses the sidebar to its icon rail, or expands it. Not on a small screen, where it is a drawer. */
      setCollapsed: (collapsed: boolean, reason: SidebarToggleReason = "agent", event?: Event) => {
        if (context.store.get().layout === "drawer") {
          throw new Error("The sidebar is a drawer on this screen; use setOpen to show or hide it.");
        }
        return change("collapsed", truthy(collapsed), { reason, event });
      },
      /** Opens or closes the drawer. Only on a small screen, where the sidebar is a drawer. */
      setOpen: (open: boolean, reason: SidebarToggleReason = "agent", event?: Event) => {
        if (context.store.get().layout !== "drawer") {
          throw new Error("The sidebar is not a drawer on this screen; use setCollapsed.");
        }
        return change("open", truthy(open), { reason, event });
      },
      /** Goes to an item, by its label or id: its link is pressed, so the app's router handles it. */
      go: (target: string) => {
        const options = context.options();
        const tree = options.tree ?? [];
        const found = findItem(tree, target);
        if (!found) {
          const labels: string[] = [];
          for (const section of tree) walk(section.items, (item) => !item.items?.length && labels.push(item.label));
          throw new Error(`The sidebar has no item "${target}". Items: ${labels.join(", ")}.`);
        }
        const { item } = found;
        if (item.items?.length) {
          throw new Error(`"${item.label}" is a group; go to one of its items: ${item.items.map((i) => i.label).join(", ")}.`);
        }
        if (item.disabled) throw new Error(`"${item.label}" is disabled.`);
        if (context.store.get().value === item.id) return `"${item.label}" is already the active item.`;
        const before = context.store.get().active;
        options.pressItem?.(item.id);
        if (context.store.get().value === item.id) return `Went to "${item.label}".`;
        context.store.set({ pending: true });
        return new Promise<string>((resolve, reject) => {
          const stop = () => {
            unsubscribe();
            clearTimeout(timer);
            waits.delete(stop);
            context.store.set({ pending: false });
          };
          const unsubscribe = context.store.subscribe(() => {
            if (context.store.get().value !== item.id) return;
            stop();
            resolve(`Went to "${item.label}".`);
          });
          const timer = setTimeout(() => {
            stop();
            reject(new Error(`The app kept ${before ? `"${before}"` : "no item"} active; "${item.label}" did not open.`));
          }, GO_MS);
          waits.add(stop);
        });
      },
    };
    const controller = context.options().controller as { attach?: (api: SidebarApi) => () => void } | undefined;
    if (controller?.attach) context.onDestroy(controller.attach(api));
    return api;
  },
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({
        "data-layout": state.layout,
        "data-collapsed": state.collapsed ? "" : undefined,
      }),
    }),
  }),
  agent: { actions: ["go", "setCollapsed", "setOpen"] },
});

const { Root: SidebarRoot } = createParts(sidebarPrimitive, { root: "nav" });

/** A handle to drive a Sidebar from outside it: select, setCollapsed and setOpen. */
export function createSidebarController() {
  return createController<SidebarApi>();
}

/** Width of the sidebar with labels, and of its icon rail, in px. */
const WIDTH = 248;
const RAIL = 52;
const SHIFT = WIDTH - RAIL;
const SLIDE = { duration: 0.32, ease: EASE_DRAWER };

function useSmallScreen(below: number) {
  const query = `(max-width: ${Math.max(0, below - 0.02)}px)`;
  return useSyncExternalStore(
    (notify) => {
      if (below <= 0 || typeof window === "undefined" || !window.matchMedia) return () => {};
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => below > 0 && typeof window !== "undefined" && Boolean(window.matchMedia?.(query).matches),
    () => false,
  );
}

const defaultLink = ({ item: _item, ...props }: SidebarLinkProps) => <a {...props} />;

export type SidebarProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> & {
  /** The groups of items, top to bottom. */
  sections: readonly SidebarSection[];
  /** Name of the navigation. Default: "Main" */
  label?: string;
  /** Controlled id of the active item. */
  value?: string | null;
  /** Active item when uncontrolled. */
  defaultValue?: string | null;
  /** Runs when a person or agent makes an item active; `details.cancel()` keeps the old one and stops the link. */
  onValueChange?: (value: string, details: ChangeDetails<"item-press">) => void;
  /** Controlled rail state: icons only, with tooltips. */
  collapsed?: boolean;
  /** Rail state when uncontrolled. Default: false */
  defaultCollapsed?: boolean;
  /** Runs when the sidebar wants to collapse or expand; `details.cancel()` keeps it as it is. */
  onCollapsedChange?: (collapsed: boolean, details: ChangeDetails<SidebarToggleReason>) => void;
  /** Controlled drawer state on a small screen. */
  open?: boolean;
  /** Drawer state when uncontrolled. Default: false */
  defaultOpen?: boolean;
  /** Runs when the drawer wants to open or close; `details.cancel()` keeps it as it is. */
  onOpenChange?: (open: boolean, details: ChangeDetails<SidebarToggleReason>) => void;
  /** Keys that collapse and expand the sidebar, or open the drawer; `false` turns them off. Default: "mod+b" */
  shortcut?: string | false;
  /** Below this viewport width, in px, the sidebar becomes a drawer; 0 never does. Default: 768 */
  drawerBelow?: number;
  /** Shown above the items, such as a workspace name. Keep its logo in a 36 px box at the left, like the item icons, and the rail shows just the logo. */
  header?: ReactNode;
  /** Shown below the items, such as the signed-in account. */
  footer?: ReactNode;
  /** Renders each item that has an `href` with the app's router link. Default: a plain `<a>` */
  renderLink?: (props: SidebarLinkProps) => ReactElement;
  /** The page beside the sidebar. When given, it moves with the sidebar's edge as it collapses. */
  children?: ReactNode;
  /** Localized label overrides. */
  labels?: Partial<typeof sidebarMessages>;
};

type RowContext = {
  value: string | null;
  rail: boolean;
  reduced: boolean;
  markerId: string;
  expanded: ReadonlySet<string>;
  labelOpacity: MotionValue<number> | number;
  railOpacity: MotionValue<number> | number;
  tailOpacity: MotionValue<number> | number;
  renderLink: (props: SidebarLinkProps) => ReactElement;
  register: (id: string) => (node: HTMLElement | null) => void;
  onItem: (item: SidebarItem, event: React.MouseEvent<HTMLElement>) => void;
  onGroup: (item: SidebarItem) => void;
};

/**
 * App navigation down the side of the page: sections, nested items, an active
 * marker that glides, counts, a header and a footer. It collapses to an icon
 * rail with tooltips by button or shortcut, becomes a drawer on small
 * screens, and renders links with any router through `renderLink`.
 */
export function Sidebar({
  sections,
  label,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  shortcut = "mod+b",
  drawerBelow = 768,
  header,
  footer,
  renderLink = defaultLink,
  children,
  labels,
  className,
  ...props
}: SidebarProps) {
  const t = useMessages("sidebar", sidebarMessages, labels);
  const { reduced } = useMotionPresets();
  const small = useSmallScreen(drawerBelow);
  const uid = useId();
  const [controller] = useState(createSidebarController);

  const [ownValue, setOwnValue] = useState(defaultValue);
  const value = valueProp !== undefined ? valueProp : ownValue;
  const [ownCollapsed, setOwnCollapsed] = useState(defaultCollapsed);
  const collapsed = collapsedProp ?? ownCollapsed;
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = small && (openProp ?? ownOpen);
  const layout: SidebarLayout = small ? "drawer" : collapsed ? "rail" : "full";

  // Groups start open when they hold the active item, and open when it moves into one.
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(
    () => new Set(findItem(sections, value)?.parents.map((parent) => parent.id) ?? []),
  );
  useEffect(() => {
    const parents = findItem(sections, value)?.parents.map((parent) => parent.id) ?? [];
    setExpanded((current) => (parents.every((id) => current.has(id)) ? current : new Set([...current, ...parents])));
  }, [sections, value]);
  const expandedList = useMemo(() => [...expanded], [expanded]);

  // Item elements by id, so an agent's go presses the real link.
  const elements = useRef(new Map<string, HTMLElement>());
  const pendingPress = useRef<{ id: string; until: number } | null>(null);
  const refs = useRef(new Map<string, (node: HTMLElement | null) => void>());
  const register = (id: string) => {
    let ref = refs.current.get(id);
    if (!ref) {
      ref = (node: HTMLElement | null) => {
        if (!node) {
          elements.current.delete(id);
          return;
        }
        elements.current.set(id, node);
        if (pendingPress.current?.id === id) {
          // One that already failed is not carried out when a person opens the drawer later.
          const due = performance.now() < pendingPress.current.until;
          pendingPress.current = null;
          if (due) queueMicrotask(() => node.isConnected && node.click());
        }
      };
      refs.current.set(id, ref);
    }
    return ref;
  };

  const press = (id: string) => {
    const element = elements.current.get(id);
    if (element?.isConnected) {
      element.click();
      return;
    }
    // Not on screen yet: open its group, or the drawer, and press it once it is there.
    pendingPress.current = { id, until: performance.now() + GO_MS };
    const parents = findItem(sections, id)?.parents.map((parent) => parent.id) ?? [];
    setExpanded((current) => new Set([...current, ...parents]));
    if (small && !open) controller.setOpen(true, "agent");
  };

  const onItem = (item: SidebarItem, event: React.MouseEvent<HTMLElement>) => {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    if (item.id !== value && !controller.select(item.id, event.nativeEvent)) {
      // The app refused: the old item stays active and the link does not go.
      event.preventDefault();
      return;
    }
    if (small && open) controller.setOpen(false, "item-press", event.nativeEvent);
  };

  const onGroup = (item: SidebarItem) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });
  };

  const toggle = (reason: SidebarToggleReason, event?: Event) => {
    if (small) controller.setOpen(!open, reason, event);
    else controller.setCollapsed(!collapsed, reason, event);
  };
  useShortcut(shortcut || null, () => toggle("shortcut"), { description: collapsed ? t("expand") : t("collapse") });
  const hint = useShortcutHint(shortcut || "");

  // Leaving the small screen closes the drawer for next time.
  useEffect(() => {
    if (!small) setOwnOpen(false);
  }, [small]);

  // Collapsing never animates the page's layout. The sidebar's own width
  // snaps once, at the start of a collapse and at the end of an expand, while
  // the panel slides by transform and its contents slide back the same
  // amount, so only the edge moves; the page beside it gets the same
  // transform, so it follows the edge, and its layout changes only once.
  const panelX = useMotionValue(collapsed ? -SHIFT : 0);
  const innerX = useTransform(panelX, (x) => -x);
  const progress = useTransform(panelX, [-SHIFT, 0], [0, 1]);
  const labelOpacity = useTransform(progress, [0.35, 1], [0, 1]);
  const railOpacity = useTransform(progress, [0, 0.4], [1, 0]);
  const [railLayout, setRailLayout] = useState(collapsed);
  const railLayoutRef = useRef(railLayout);
  railLayoutRef.current = railLayout;
  const mainX = useMotionValue(0);
  const syncMain = () => mainX.set(WIDTH + panelX.get() - (railLayoutRef.current ? RAIL : WIDTH));
  useEffect(() => panelX.on("change", syncMain));
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-place the page each time the sidebar's width snaps.
  useLayoutEffect(syncMain, [railLayout]);

  const firstRun = useRef(true);
  useLayoutEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const target = collapsed ? -SHIFT : 0;
    if (reduced) {
      panelX.jump(target);
      setRailLayout(collapsed);
      return;
    }
    if (collapsed) setRailLayout(true);
    const controls = animate(panelX, target, {
      ...SLIDE,
      onComplete: () => {
        if (!collapsed) setRailLayout(false);
      },
    });
    return () => controls.stop();
  }, [collapsed, reduced, panelX]);

  const handleValueChange = (next: string, details: ChangeDetails<"item-press">) => {
    onValueChange?.(next, details);
    if (!details.canceled && valueProp === undefined) setOwnValue(next);
  };
  const handleCollapsedChange = (next: boolean, details: ChangeDetails<SidebarToggleReason>) => {
    onCollapsedChange?.(next, details);
    if (!details.canceled && collapsedProp === undefined) setOwnCollapsed(next);
  };
  const handleOpenChange = (next: boolean, details: ChangeDetails<SidebarToggleReason>) => {
    onOpenChange?.(next, details);
    if (!details.canceled && openProp === undefined) setOwnOpen(next);
  };

  const navLabel = label ?? t("label");
  const rows: Omit<RowContext, "rail" | "labelOpacity" | "railOpacity" | "tailOpacity"> = {
    value,
    reduced,
    markerId: `${uid}-marker`,
    expanded,
    renderLink,
    register,
    onItem,
    onGroup,
  };
  const rail = layout === "rail";

  const body = (mode: "panel" | "drawer") => (
    <PanelBody
      ctx={
        mode === "drawer"
          ? { ...rows, rail: false, labelOpacity: 1, railOpacity: 0, tailOpacity: 1 }
          : { ...rows, rail, labelOpacity, railOpacity, tailOpacity: progress }
      }
      sections={sections}
      header={header}
      footer={footer}
      toggle={
        mode === "panel" ? (
          <ToggleRow
            collapsed={collapsed}
            rail={rail}
            labelOpacity={labelOpacity}
            text={collapsed ? t("expand") : t("collapse")}
            hint={shortcut ? hint : null}
            shortcut={shortcut || null}
            onToggle={(event) => toggle("trigger-press", event.nativeEvent)}
          />
        ) : null
      }
    />
  );

  return (
    <div
      {...props}
      className={cn("relative flex h-full min-h-0 w-full overflow-hidden", small && "flex-col", className)}
    >
      <SidebarRoot
        value={value}
        tree={sections}
        expanded={expandedList}
        collapsed={collapsed}
        layout={layout}
        open={open}
        pressItem={press}
        controller={controller}
        onValueChange={handleValueChange}
        onCollapsedChange={handleCollapsedChange}
        onOpenChange={handleOpenChange}
        aria-label={navLabel}
        className={cn(
          small ? "flex h-14 shrink-0 items-center gap-2 border-b border-border px-3" : "relative z-10 h-full shrink-0",
        )}
        style={small ? undefined : { width: railLayout ? RAIL : WIDTH }}
      >
        {small ? (
          <Drawer
            side="left"
            open={open}
            onOpenChange={(next, details) => {
              let accepted = false;
              try {
                accepted = controller.setOpen(next, details.reason as SidebarToggleReason, details.event as Event | undefined);
              } catch {
                accepted = false;
              }
              if (!accepted) details.cancel();
            }}
          >
            <DrawerTrigger
              aria-label={t("openMenu")}
              aria-keyshortcuts={shortcut ? hint.ariaKeyshortcuts : undefined}
              className="w-9 px-0"
            >
              <Menu aria-hidden="true" className="size-4" />
            </DrawerTrigger>
            <DrawerBackdrop />
            <DrawerContent showCloseButton labels={{ close: t("closeMenu") }} className="gap-0 px-0 pt-14 pb-3">
              <DrawerTitle className="sr-only">{navLabel}</DrawerTitle>
              {body("drawer")}
            </DrawerContent>
          </Drawer>
        ) : (
          // A still clip at the sidebar's left edge: the panel slides out of
          // it to the left, and may lie over the page to the right.
          <div className="absolute inset-y-0 left-0 [clip-path:inset(0_-100vw_0_0)]" style={{ width: WIDTH }}>
            <motion.div style={{ x: panelX }} className="h-full w-full overflow-hidden border-r border-border bg-card">
              <motion.div style={{ x: innerX }} className="h-full w-full">
                {body("panel")}
              </motion.div>
            </motion.div>
          </div>
        )}
      </SidebarRoot>
      {children !== undefined ? (
        <motion.div style={small ? undefined : { x: mainX }} className="relative min-h-0 min-w-0 flex-1">
          {children}
        </motion.div>
      ) : null}
    </div>
  );
}

function PanelBody({
  ctx,
  sections,
  header,
  footer,
  toggle,
}: {
  ctx: RowContext;
  sections: readonly SidebarSection[];
  header?: ReactNode;
  footer?: ReactNode;
  toggle: ReactNode;
}) {
  const uid = useId();
  return (
    <LayoutGroup id={ctx.markerId}>
      <div className="flex h-full w-full flex-col">
        {header ? <div className="shrink-0 px-2 pt-3 pb-1">{header}</div> : null}
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-2 pt-1 pb-2 [scrollbar-width:thin]">
          {sections.map((section) => {
            const titleId = `${uid}-${section.id}`;
            return (
              <div key={section.id} className="pt-2">
                {section.title ? (
                  <div className="relative flex h-8 items-center">
                    <motion.span
                      id={titleId}
                      style={{ opacity: ctx.labelOpacity }}
                      className="truncate pl-3 text-xs font-medium text-muted-foreground"
                    >
                      {section.title}
                    </motion.span>
                    {/* In the rail, a short rule stands where the heading was. */}
                    <motion.span
                      aria-hidden="true"
                      style={{ opacity: ctx.railOpacity }}
                      className="absolute top-1/2 left-2.5 h-px w-4 bg-border-strong"
                    />
                  </div>
                ) : null}
                <ul aria-labelledby={section.title ? titleId : undefined} className="flex flex-col gap-0.5">
                  {section.items.map((item) => (
                    <Row key={item.id} item={item} depth={0} ctx={ctx} />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        {footer ? <div className="shrink-0 border-t border-border px-2 py-2">{footer}</div> : null}
        {toggle ? <div className="shrink-0 px-2 pb-3 pt-1">{toggle}</div> : null}
      </div>
    </LayoutGroup>
  );
}

function containsActive(item: SidebarItem, value: string | null): boolean {
  return Boolean(item.items?.some((child) => child.id === value || containsActive(child, value)));
}

function Row({ item, depth, ctx }: { item: SidebarItem; depth: number; ctx: RowContext }) {
  const listId = useId();
  // The tooltip points at the icon: in the rail the rest of the row is out of sight.
  const [iconBox, setIconBox] = useState<HTMLSpanElement | null>(null);
  const group = Boolean(item.items?.length);
  const open = group && ctx.expanded.has(item.id);
  const active = item.id === ctx.value;
  // A closed group holding the active item wears the marker for it.
  const marked = active || (group && !open && containsActive(item, ctx.value));
  const count = item.count;

  const inner = (
    <>
      {marked ? (
        <motion.span
          layoutId={ctx.markerId}
          aria-hidden="true"
          transition={ctx.reduced ? { duration: 0 } : SPRING_GLIDE}
          className="pointer-events-none absolute inset-0"
        >
          <span className="absolute top-0 left-0 size-9 rounded-full bg-surface-3" />
          <motion.span
            style={{ opacity: ctx.tailOpacity }}
            className="absolute inset-y-0 right-0 left-[18px] rounded-r-full bg-surface-3"
          />
        </motion.span>
      ) : null}
      <span
        ref={setIconBox}
        className={cn(
          "relative grid size-9 shrink-0 place-items-center rounded-full transition-colors",
          ctx.rail && !marked && "group-hover/row:bg-surface-2",
          ctx.rail && "group-focus-visible/row:outline-2 group-focus-visible/row:-outline-offset-2 group-focus-visible/row:outline-ring",
        )}
      >
        {depth > 0 ? (
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 rounded-full transition-colors",
              active ? "bg-foreground" : "bg-border-strong group-hover/row:bg-muted-foreground",
            )}
          />
        ) : item.icon ? (
          <span aria-hidden="true" className="grid size-4 place-items-center [&_svg]:size-4">
            {item.icon}
          </span>
        ) : (
          <span aria-hidden="true" className="text-xs font-semibold uppercase">
            {item.label.slice(0, 1)}
          </span>
        )}
        {count ? (
          // In the rail the count becomes a dot on the icon.
          <motion.span
            aria-hidden="true"
            style={{ opacity: ctx.railOpacity }}
            className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-fader-accent"
          />
        ) : null}
      </span>
      <motion.span style={{ opacity: ctx.labelOpacity }} className="relative min-w-0 flex-1 truncate text-left">
        {item.label}
      </motion.span>{" "}
      {count !== undefined ? (
        <motion.span style={{ opacity: ctx.labelOpacity }} className="relative shrink-0 pr-3">
          <RollingCounter
            value={count}
            size="sm"
            aria-label={String(count)}
            className="text-xs font-medium text-muted-foreground"
          />
        </motion.span>
      ) : null}
      {group ? (
        <motion.span style={{ opacity: ctx.labelOpacity }} className="relative shrink-0 pr-3">
          <motion.span
            aria-hidden="true"
            className="grid place-items-center"
            initial={false}
            animate={{ rotate: open ? 90 : 0 }}
            transition={ctx.reduced ? { duration: 0 } : SPRING_GLIDE}
          >
            <ChevronRight className="size-3.5 text-muted-foreground" />
          </motion.span>
        </motion.span>
      ) : null}
    </>
  );

  const rowClass = cn(
    "group/row relative flex h-9 w-full cursor-pointer select-none items-center gap-2 rounded-full text-sm outline-none",
    "transition-colors duration-150",
    active ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
    !ctx.rail && !marked && "hover:bg-surface-2",
    !ctx.rail && "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
    item.disabled && "cursor-not-allowed opacity-50 hover:bg-transparent hover:text-muted-foreground",
  );

  const element = (triggerProps: Record<string, unknown>) => {
    const shared = {
      ...triggerProps,
      ref: mergeRefs(triggerProps.ref as React.Ref<HTMLElement> | undefined, ctx.register(item.id)),
      className: rowClass,
      "aria-disabled": item.disabled || undefined,
      "data-active": active ? "" : undefined,
      children: inner,
    };
    if (group) {
      return (
        <button
          {...shared}
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => ctx.onGroup(item)}
        />
      );
    }
    const onClick = (event: React.MouseEvent<HTMLElement>) => {
      (triggerProps.onClick as ((event: React.MouseEvent<HTMLElement>) => void) | undefined)?.(event);
      ctx.onItem(item, event);
    };
    if (item.href) {
      // The trigger defaults to a button; a link has no button type.
      const { type: _type, ...linkProps } = shared as Omit<SidebarLinkProps, "href" | "item">;
      return ctx.renderLink({
        ...linkProps,
        href: item.href,
        item,
        "aria-current": active ? "page" : undefined,
        onClick,
      });
    }
    return <button {...shared} type="button" aria-current={active ? "true" : undefined} onClick={onClick} />;
  };

  return (
    <motion.li layout={ctx.reduced ? false : "position"} transition={SPRING_GLIDE} className="relative">
      <Tooltip disabled={!ctx.rail} type="label">
        <TooltipTrigger render={(triggerProps) => element(triggerProps)} />
        <TooltipContent side="right" anchor={iconBox ?? undefined}>
          {item.label}
          {count !== undefined ? (
            <span className="tabular-nums opacity-60">
              {/* This text also names the row, where "Inbox12" would be read as one word. */}
              <span className="sr-only">, </span>
              {count}
            </span>
          ) : null}
        </TooltipContent>
      </Tooltip>
      {group ? (
        <AnimatePresence initial={false}>
          {open ? (
            <motion.ul
              id={listId}
              key="items"
              aria-label={item.label}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={ctx.reduced ? { duration: 0 } : { duration: 0.18, ease: EASE_OUT }}
              // The thread under the group's icon ties its items to it, in the rail as well.
              className="relative mt-0.5 flex flex-col gap-0.5 before:absolute before:top-0 before:bottom-4 before:left-[17.5px] before:w-px before:bg-border"
            >
              {item.items?.map((child) => (
                <Row key={child.id} item={child} depth={depth + 1} ctx={ctx} />
              ))}
            </motion.ul>
          ) : null}
        </AnimatePresence>
      ) : null}
    </motion.li>
  );
}

function ToggleRow({
  collapsed,
  rail,
  labelOpacity,
  text,
  hint,
  shortcut,
  onToggle,
}: {
  collapsed: boolean;
  rail: boolean;
  labelOpacity: MotionValue<number>;
  text: string;
  hint: { text: string; ariaKeyshortcuts: string } | null;
  shortcut: string | null;
  onToggle: (event: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const [iconBox, setIconBox] = useState<HTMLSpanElement | null>(null);
  return (
    <Tooltip disabled={!rail} type="label" shortcut={shortcut ?? undefined}>
      <TooltipTrigger
        render={(triggerProps) => (
          <button
            {...triggerProps}
            type="button"
            aria-keyshortcuts={hint?.ariaKeyshortcuts || undefined}
            onClick={onToggle}
            className={cn(
              "group/row relative flex h-9 w-full cursor-pointer select-none items-center gap-2 rounded-full text-sm text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground",
              !rail && "hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
            )}
          >
            <span
              ref={setIconBox}
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-full transition-colors",
                rail &&
                  "group-hover/row:bg-surface-2 group-focus-visible/row:outline-2 group-focus-visible/row:-outline-offset-2 group-focus-visible/row:outline-ring",
              )}
            >
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <motion.span style={{ opacity: labelOpacity }} className="min-w-0 flex-1 truncate text-left">
              {text}
            </motion.span>
            {hint?.text ? (
              <motion.kbd
                aria-hidden="true"
                style={{ opacity: labelOpacity }}
                className="mr-2 shrink-0 rounded-md border border-border px-1.5 font-sans text-[11px] text-muted-foreground"
              >
                {hint.text}
              </motion.kbd>
            ) : null}
          </button>
        )}
      />
      <TooltipContent side="right" anchor={iconBox ?? undefined}>
        {text}
        {shortcut ? <TooltipShortcut /> : null}
      </TooltipContent>
    </Tooltip>
  );
}
