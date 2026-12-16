"use client";

import { type ChangeDetails, definePrimitive, dispatch } from "@ui-sdk/core";
import { createParts, usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { type ComponentProps, type ReactElement, type ReactNode, useEffect, useRef } from "react";
import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuTrigger } from "@/components/ui/menu";
import { EASE_OUT, POPUP_EXIT_MS } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for Breadcrumb. */
export const breadcrumbMessages = {
  trail: "Breadcrumb",
  more: "Show hidden pages",
};

export type BreadcrumbItem = {
  /** Name of the page, as shown. */
  label: string;
  /** Address of the page. Without one the crumb is plain text. */
  href?: string;
  /** Icon before the name. */
  icon?: ReactNode;
};

type BreadcrumbReason = "link-press" | "item-press" | "imperative";
/** What `onNavigate` receives; `cancel()` stops the browser from following the link. */
export type BreadcrumbNavigateDetails = ChangeDetails<BreadcrumbReason>;

type BreadcrumbPrimitiveOptions = {
  items: BreadcrumbItem[];
  onNavigate?: (item: BreadcrumbItem, details: BreadcrumbNavigateDetails) => void;
};

/** One name per place in the trail, so a folder may hold another of the same name. */
const keyOf = (item: BreadcrumbItem, index: number) => `${index}:${item.href ?? item.label}`;
const addressOf = (item: BreadcrumbItem) => item.href ?? item.label;

type TrailOptions = Pick<BreadcrumbPrimitiveOptions, "items">;

const describe = ({ items }: TrailOptions) => ({
  current: items.at(-1)?.label ?? "",
  path: items.map((item) => item.label).join(" / "),
  // Whether any page before the current one has an address.
  canGo: items.slice(0, -1).some((item) => item.href),
});

const crumbsOf = ({ items }: TrailOptions) =>
  items.map((item) => ({ value: addressOf(item), label: item.label }));

/** A click that asks for a new tab or window is the browser's, not the app's. */
const isPlainClick = (event: Event) => {
  const { button, metaKey, ctrlKey, shiftKey, altKey } = event as MouseEvent;
  return !button && !metaKey && !ctrlKey && !shiftKey && !altKey;
};

const breadcrumbPrimitive = definePrimitive({
  name: "breadcrumb",
  options: { items: "value", onNavigate: "callback" },
  controlled: ["current", "path"],
  state: (options: BreadcrumbPrimitiveOptions) => describe(options),
  sync: describe,
  api: (context) => {
    // True while an agent's step clicks the link, which the app has already answered.
    let answered = false;
    return {
      crumbs: () => crumbsOf(context.options()),
      /** Tells the app about a press and keeps the browser still when the app moves by itself. */
      follow: (key: string, event: Event, reason: BreadcrumbReason = "link-press") => {
        const item = context.options().items.find((entry, index) => keyOf(entry, index) === key);
        if (!item || answered || event.defaultPrevented || !isPlainClick(event)) return;
        if (dispatch(context, "onNavigate", item, { reason, event })) event.preventDefault();
      },
      /** Goes to a crumb of the trail, by its name or address. */
      go: (value: string) => {
        const { items } = context.options();
        const index = items.findIndex((item) => addressOf(item) === value || item.label === value);
        const item = items[index];
        if (!item) throw new Error(`No crumb "${value}". The trail: ${context.store.get().path}.`);
        if (index === items.length - 1) throw new Error(`"${item.label}" is the current page.`);
        if (!item.href) throw new Error(`"${item.label}" has no page to go to.`);
        if (dispatch(context, "onNavigate", item, { reason: "imperative" })) return;
        answered = true;
        try {
          context.element("link", keyOf(item, index))?.click();
        } finally {
          answered = false;
        }
      },
    };
  },
  slots: (slot) => ({
    root: slot({}),
    link: slot<{ value: string }>({
      props: { value: "string" },
      press: ({ api, key }, event) => {
        if (event) api.follow(String(key), event);
      },
    }),
    page: slot({
      // Takes focus when the link a person pressed turns into the current page.
      attrs: () => ({ "aria-current": "page", tabindex: "-1" }),
    }),
  }),
  agent: { actions: ["go"], items: (api) => api.crumbs(), closed: true, shown: (state) => state.canGo },
});

// UI SDK fixes a primitive's actions when it is defined, so a trail with no page
// to go to answers an agent through this one, which has nothing to call. Both sit
// on the same element and `shown` picks one, so crumbs still slide as the trail grows.
const fixedBreadcrumbPrimitive = definePrimitive({
  name: "breadcrumb",
  options: { items: "value" },
  controlled: ["current", "path"],
  state: describe,
  sync: describe,
  api: (context) => ({ crumbs: () => crumbsOf(context.options()) }),
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: [], items: (api) => api.crumbs(), shown: (state) => !state.canGo },
});

const { Root: FixedRoot } = createParts(fixedBreadcrumbPrimitive, { root: "nav" });

const { Link: LinkPart, Page: PagePart } = createParts(breadcrumbPrimitive, {
  root: "nav",
  link: "a",
  page: "span",
});

// biome-ignore lint/a11y/useAnchorContent: the crumb puts its name inside
const plainLink = (item: BreadcrumbItem) => <a href={item.href} />;

type Crumb = { item: BreadcrumbItem; index: number; key: string };

/** One place in the trail. While it leaves, it is out of reach for keyboards and screen readers. */
function Place(props: ComponentProps<typeof motion.li>) {
  return <motion.li {...props} inert={!useIsPresent()} />;
}

/** A crumb's link. One that is leaving is only its picture, since the page may have a new link by then. */
function CrumbLink({
  value,
  render,
  ...props
}: {
  value: string;
  render: ReactElement;
  className?: string;
  children: ReactNode;
}) {
  return useIsPresent() ? <LinkPart {...props} value={value} render={render} /> : <span {...props} />;
}

function CrumbBody({ item }: { item: BreadcrumbItem }) {
  return (
    <>
      {item.icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0 [&_svg]:size-4">
          {item.icon}
        </span>
      ) : null}
      <span className="truncate">{item.label}</span>
    </>
  );
}

export type BreadcrumbProps = Omit<ComponentProps<"nav">, "children"> & {
  /** The trail from the first page to the current one, which comes last. */
  items: BreadcrumbItem[];
  /** Places in the trail, at least 3: the first page, the menu and the current page. A longer trail keeps its first and last pages and puts the middle in the menu. A smaller number counts as 3. Default: 4 */
  maxItems?: number;
  /** Draws a crumb's link with your router. Default: a plain `<a href>` */
  renderLink?: (item: BreadcrumbItem) => ReactElement;
  /** Callback fired when a person or an agent goes to a crumb; `details.cancel()` lets you move there yourself. A press your own link from `renderLink` already stopped with `preventDefault()` is not reported. */
  onNavigate?: (item: BreadcrumbItem, details: BreadcrumbNavigateDetails) => void;
  /** Sign between two crumbs; `null` shows none. Default: a chevron */
  separator?: ReactNode;
  /** Localized accessible label overrides. */
  labels?: Partial<typeof breadcrumbMessages>;
};

/**
 * Navigation trail with links, the current page, and middle pages folded into
 * a menu when it is long. Crumbs slide in and out as the path changes. An agent
 * can read the whole path and go to any page of it, also one inside the menu.
 */
export function Breadcrumb({
  items,
  maxItems = 4,
  renderLink = plainLink,
  onNavigate,
  separator,
  labels,
  className,
  ...props
}: BreadcrumbProps) {
  const t = useMessages("breadcrumb", breadcrumbMessages, labels);
  const { reduced, layout } = useMotionPresets();
  const trailRef = useRef<HTMLOListElement>(null);
  const pressed = useRef(false);

  const handle = usePrimitive(breadcrumbPrimitive, {
    items,
    onNavigate: (item, details) => {
      pressed.current = details.reason !== "imperative";
      onNavigate?.(item, details);
    },
  });

  const path = items.map(keyOf).join("\n");
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the path changes
  useEffect(() => {
    if (!pressed.current) return;
    pressed.current = false;
    // The pressed link is gone or is the current page now. Keep the keyboard in the trail.
    const trail = trailRef.current;
    const active = document.activeElement;
    if (trail && (active === document.body || trail.contains(active))) {
      trail.querySelector<HTMLElement>("li:not([inert]) [aria-current=page]")?.focus({ preventScroll: true });
    }
  }, [path]);

  const crumbs: Crumb[] = items.map((item, index) => ({ item, index, key: keyOf(item, index) }));
  const places = Math.max(3, maxItems);
  // The menu takes one place, so it always stands for two pages or more.
  const folded = crumbs.length > places ? crumbs.slice(1, crumbs.length - (places - 2)) : [];
  const shown = crumbs.filter((crumb) => !folded.includes(crumb));

  const away = reduced ? { opacity: 0 } : { opacity: 0, x: -10 };
  const motionProps = {
    layout: reduced ? false : ("position" as const),
    layoutDependency: path,
    initial: away,
    animate: reduced ? { opacity: 1 } : { opacity: 1, x: 0 },
    exit: { ...away, transition: { duration: POPUP_EXIT_MS / 1000, ease: EASE_OUT } },
    transition: layout,
  };

  const sign = (
    <span aria-hidden="true" className="inline-flex shrink-0 text-muted-foreground/60">
      {separator === undefined ? <ChevronRight className="size-3.5 rtl:rotate-180" /> : separator}
    </span>
  );

  const crumb = ({ item, index, key }: Crumb) => {
    const current = index === items.length - 1;
    return (
      <Place
        key={key}
        {...motionProps}
        className={cn(
          // The color sits here, so it fades when a link turns into the current page.
          "flex min-w-0 items-center gap-1 transition-colors duration-200",
          current ? "font-medium text-foreground" : "text-muted-foreground",
        )}
      >
        {index > 0 ? sign : null}
        {current ? (
          <PagePart className="inline-flex h-7 min-w-0 max-w-56 items-center gap-1.5 rounded-md px-1 focus-visible:outline-2 focus-visible:outline-ring">
            <CrumbBody item={item} />
          </PagePart>
        ) : item.href ? (
          <CrumbLink
            value={key}
            render={renderLink(item)}
            className="inline-flex h-7 min-w-0 max-w-48 items-center gap-1.5 rounded-md px-1 transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <CrumbBody item={item} />
          </CrumbLink>
        ) : (
          <span className="inline-flex h-7 min-w-0 max-w-48 items-center gap-1.5 px-1">
            <CrumbBody item={item} />
          </span>
        )}
      </Place>
    );
  };

  const more = (
    <Place key="more" {...motionProps} className="flex items-center gap-1">
      {sign}
      <Menu
        onAction={(key, details) => {
          if (details.event) handle.api.follow(key, details.event, "item-press");
        }}
      >
        <MenuTrigger
          aria-label={t("more")}
          className="group/more size-7 border-transparent bg-transparent px-0 text-muted-foreground shadow-none hover:border-transparent hover:text-foreground data-[open]:border-transparent data-[open]:text-foreground"
        >
          <MoreHorizontal
            aria-hidden="true"
            className="size-4 transition-[rotate] duration-[var(--spring-swap-duration)] ease-[var(--spring-swap)] group-data-[open]/more:rotate-90 motion-reduce:transition-none"
          />
        </MenuTrigger>
        <MenuContent align="start" className="min-w-40">
          {folded.map(({ item, key }) => (
            <MenuItem key={key} value={key} disabled={!item.href} render={item.href ? renderLink(item) : undefined}>
              {item.icon ? <MenuItemIcon>{item.icon}</MenuItemIcon> : null}
              {item.label}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
      {/* The menu's rows exist only while it is open. These keep every page a
          real link for a crawler, and let an agent go there with the menu closed. */}
      <span hidden>
        {folded.map(({ item, key }) =>
          item.href ? (
            <CrumbLink key={key} value={key} render={renderLink(item)}>
              {item.label}
            </CrumbLink>
          ) : null,
        )}
      </span>
    </Place>
  );

  return usePart(
    handle,
    "root",
    {},
    {
      ...props,
      render: <FixedRoot items={items} />,
      "aria-label": props["aria-label"] ?? t("trail"),
      className: cn("min-w-0 text-sm", className),
      children: (
        <ol ref={trailRef} className="relative m-0 flex list-none flex-wrap items-center gap-1 p-0">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.flatMap((entry) => (folded.length > 0 && entry.index === 0 ? [crumb(entry), more] : [crumb(entry)]))}
          </AnimatePresence>
        </ol>
      ),
    },
    "nav",
  );
}
