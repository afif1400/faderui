"use client";

import { definePrimitive } from "@ui-sdk/core";
import { matchRanges } from "@ui-sdk/core/text-match";
import { type AgentAction, type AgentComponent, createAgent } from "@ui-sdk/react/agent";
import { elementOf } from "@ui-sdk/react/observe";
import { createParts } from "@ui-sdk/react/primitive";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@/components/ui/scroll-area";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for `AgentPermissions`. */
export const agentPermissionsMessages = {
  heading: "Agent permissions",
  reset: "Reset",
  allow: "Allow",
  ask: "Ask",
  deny: "Deny",
  control: "Agent access to {label}",
  everythingElse: "Everything else",
  controlElse: "Agent access to everything else",
  alwaysAsks: "always asks",
  more: "{count} more on this page follow Everything else",
  empty: "Nothing here for an agent to use",
};

/** What the agent may do with a component: run the step, ask a person first, or refuse it. */
export type AgentPermission = "allow" | "ask" | "deny";

/** What a person chose. Plain data, so it can be stored and sent to a server as it is. */
export type AgentPolicy = {
  /** Applies to every component without a rule of its own. */
  default: AgentPermission;
  /** Choices for single components, like `{ "select:Region": "deny" }`. The key is the kind and the name, which `agentPermissionKey({ component, label })` puts together. */
  rules: Record<string, AgentPermission>;
};

type Agent = ReturnType<typeof createAgent>;

/** The part of the `createAgent()` bridge the panel reads. */
export type AgentPermissionsBridge = Pick<Agent, "snapshot" | "subscribe">;

type AllowContext = {
  /** Aborts when the step stops waiting, because the turn was stopped or nobody answered in time. */
  signal: AbortSignal;
};

/**
 * The key of a component's rule: its kind and its name, like `select:Region`.
 * Refs change on every load and names do not, so a stored policy keeps working.
 * Two components with the same kind and name share one rule.
 */
export function agentPermissionKey({
  component,
  label,
}: {
  /** Kind of component, like `select`. */
  component: string;
  /** Its accessible name. */
  label?: string;
}) {
  return `${component}:${label ?? ""}`;
}

type KeyedComponent = { ref: string; component: string; label?: string; open?: unknown };

/** Popups that take their title's name while they are open, and their trigger's while closed. */
const TITLED = new Set(["alert-dialog", "dialog", "drawer", "popover"]);

/** The keys a component's rule may be under: its name now and, for an open popup, the name it has closed. */
function keysOf({ ref, component, label, open }: KeyedComponent): string[] {
  const keys = [agentPermissionKey({ component, label })];
  const trigger = open === true && TITLED.has(component) ? elementOf(ref) : undefined;
  if (trigger?.matches(PRESSABLE)) {
    const name = trigger.getAttribute("aria-label") ?? trigger.textContent ?? "";
    keys.push(agentPermissionKey({ component, label: name.replace(/\s+/g, " ").trim() }));
  }
  return [...new Set(keys)];
}

/** What the policy says about one component: its own rules, or the choice for everything else. */
function permissionsOf(keys: string[], { default: fallback, rules }: AgentPolicy): AgentPermission[] {
  const own = keys.flatMap((key) => rules[key] ?? []);
  return own.length ? own : [fallback];
}

/** The strictest of several answers. An unknown value, as from old storage, counts as Deny. */
function strictest(permissions: AgentPermission[]): AgentPermission {
  if (permissions.every((permission) => permission === "allow")) return "allow";
  return permissions.every((permission) => permission === "allow" || permission === "ask") ? "ask" : "deny";
}

/** A component a step reaches. */
type Reached = {
  keys: string[];
  /** It only changes along with the one the step uses, so it counts when it has a rule of its own. */
  aside?: boolean;
};

type Control = Reached & { item: AgentComponent; el?: Element };

type Page = {
  controls: Control[];
  /** Too many components to list: one that is missing here has no rule of its own. */
  partial: boolean;
};

/** What UI SDK presses by its text inside a component, and a link, which it presses by name. */
const BUTTONS = 'button, [role="button"], [role^="menuitem"]';
const PRESSABLE = `${BUTTONS}, a[href]`;

/** A press on what they sit on does nothing to them. */
const HINTS = new Set(["hover-card", "tooltip"]);

/** Their own actions show, move or pick, and leave the controls placed inside them as they are. */
const LEAVES_CONTENT = new Set([
  "accordion",
  "alert-dialog",
  "carousel",
  "collapsible",
  "dialog",
  "drawer",
  "hover-card",
  "listbox",
  "menu",
  "menubar",
  "navigation-menu",
  "pagination",
  "popover",
  "resizable",
  "sortable-list",
  "stepper",
  "tabs",
  "tooltip",
  "tree",
  "waterfall",
]);

const TEXT_FIELDS = new Set(["input", "textarea", "token-input"]);

let reader: Agent | undefined;
/** A bridge that only reads: it sees the components and refs the app's own bridge acts on. */
function getReader() {
  reader ??= createAgent();
  return reader;
}

const opens = ({ actions }: AgentComponent) => actions.includes("setOpen");

function toControls(items: AgentComponent[]): Control[] {
  return items
    .filter((item) => !item.offPage && (item.actions.length > 0 || item.disabled))
    .map((item) => ({ item, keys: keysOf(item), el: elementOf(item.ref) }));
}

/** The name a step's component has now. */
const labelOf = ({ ref, label }: AgentAction) =>
  getReader()
    .snapshot()
    .find((item) => item.ref === ref)?.label ?? label;

function readControls(): Page {
  const items = getReader().snapshot();
  return { controls: toControls(items), partial: items.some(({ ref }) => ref === "more") };
}

/** A snapshot stops at 100 components. This adds the step's own and every one that has a rule. */
async function completeControls({ controls }: Page, ref: string, { rules }: AgentPolicy): Promise<Page> {
  const byRef = new Map(controls.map((control) => [control.item.ref, control]));
  const queries = [
    { within: ref },
    ...Object.keys(rules).map((key) => {
      const at = key.indexOf(":");
      const [kind, text] = [key.slice(0, at), key.slice(at + 1)];
      return /[\p{L}\p{N}]/u.test(text) ? { kind, text } : { kind };
    }),
  ];
  for (const query of queries) {
    const found = await getReader().query(query);
    for (const control of "error" in found ? [] : toControls(found)) byRef.set(control.item.ref, control);
  }
  return { controls: [...byRef.values()], partial: true };
}

/** Compares the way UI SDK does, whatever the case and accents. */
const contains = (text: string, part: string) =>
  matchRanges(text.replace(/[ßẞ]/g, "ss"), part, "contains").length > 0;
const wordsIn = (text: string) => text.replace(/[ßẞ]/g, "ss").match(/[\p{L}\p{N}]+/gu) ?? [];
const holdsWords = (text: string, words: string) => wordsIn(words).every((word) => contains(text, word));

/** Everything an element may be called. Wider than its real name, so it never misses one. */
function wordsFor(el: Element) {
  const named = [el, ...el.querySelectorAll("[aria-label], [title], [alt]")].flatMap((node) =>
    ["aria-label", "title", "alt"].map((name) => node.getAttribute(name)),
  );
  const labelledBy = (el.getAttribute("aria-labelledby") ?? "").split(/\s+/).map((id) => document.getElementById(id));
  const labels = "labels" in el ? [...((el.labels as NodeListOf<Element> | null) ?? [])] : [];
  return [el.textContent, ...named, ...[...labelledBy, ...labels].map((node) => node?.textContent)]
    .filter(Boolean)
    .join(" ");
}

/** The buttons a `press` step may click: the one it will, and any other it could mean. Empty when that cannot be told. */
function pressedBy({ args: [text], component, ref }: AgentAction, own: AgentComponent | undefined): Element[] {
  const el = elementOf(ref);
  const isPopup = own ? opens(own) : component === "tooltip";
  if (el?.matches(PRESSABLE) && (text === undefined || !isPopup)) return [el];
  if (text === undefined) {
    // A submenu's trigger is its own element. A collapsible's is the only button in it, or unknown.
    if (el?.getAttribute("data-slot") === `${component}-trigger`) return [el];
    const inside = [...(el?.querySelectorAll(PRESSABLE) ?? [])];
    return inside.length === 1 ? inside : [];
  }
  if (typeof text !== "string") return [];
  const listed = own?.buttons ?? [];
  const exact = listed.filter((name) => contains(name, text) && contains(text, name));
  // Either the button holds the step's words, or the step holds all the words of the button.
  const near = (name: string) => holdsWords(name, text) || (wordsIn(name).length > 1 && holdsWords(text, name));
  const names = exact.length ? exact : listed.filter(near);
  const areas = [el, ...document.querySelectorAll(`[data-slot="${component}-content"]`)];
  const buttons = new Set(areas.flatMap((area) => [...(area?.querySelectorAll(BUTTONS) ?? [])]));
  if (el?.matches(BUTTONS)) buttons.add(el);
  return [...buttons].filter((button) => {
    if (button.closest("[data-agent-hidden]")) return false;
    const words = wordsFor(button);
    return names.some((name) => wordsIn(words).length === 0 || holdsWords(words, name));
  });
}

/** The innermost of the controls around an element. */
const innermost = (controls: Control[], el: Element) =>
  controls
    .filter((control) => control.el?.contains(el))
    .find((control, _at, around) => !around.some((other) => other.el !== control.el && control.el?.contains(other.el ?? null)));

/** The components a button belongs to, or nothing when that cannot be told. */
function ownersOf(button: Element, step: AgentAction, { controls, partial }: Page): Reached[] | undefined {
  const same = controls.filter(({ el, item }) => el === button && !HINTS.has(item.component));
  if (same.length) {
    const isTrigger = button.matches("[aria-haspopup], [aria-expanded]") && !same.some(({ item }) => opens(item));
    return partial && isTrigger ? [...same, { keys: [] }] : same;
  }
  const own: Reached = controls.find(({ item }) => item.ref === step.ref) ?? { keys: keysOf(step) };
  const slot = button.getAttribute("data-slot");
  if (slot === null) {
    // The app's own button: it belongs to the component right around it.
    const el = elementOf(step.ref);
    return [innermost(controls.filter((each) => !each.el?.contains(el ?? null)), button) ?? own];
  }
  const isPartOf = (component: string) => slot === component || slot.startsWith(`${component}-`);
  const kin = controls.filter(({ item }) => isPartOf(item.component));
  const around = innermost(kin, button);
  if (around) return [around];
  if (isPartOf(step.component)) return [own];
  return kin.length ? kin : undefined;
}

/** What changes with a control: the boxes a "select all" sets, its group, and the toggle it releases. */
function changedWith({ item, el }: Control, { controls }: Page): Reached[] {
  if (!el || !["checkbox", "toggle"].includes(item.component)) return [];
  const ids = (el.getAttribute("aria-controls") ?? "").split(/\s+/);
  const kin = controls.filter((each) => each.el !== el && each.item.component === item.component);
  const groups = kin.filter((each) => each.el?.contains(el));
  const released = kin.filter(
    (each) =>
      each.el?.getAttribute("aria-pressed") === "true" &&
      groups.some((group) => !group.item.multiple && group.el?.contains(each.el ?? null)),
  );
  return [
    ...kin.filter((each) => ids.includes(each.el?.id || " ")),
    ...[...groups, ...released].map(({ keys }) => ({ keys, aside: true })),
  ];
}

/** Every component a step acts on, its own first, or nothing when that cannot be told. */
function reachedBy(step: AgentAction, page: Page): Reached[] | undefined {
  const { ref, component, action } = step;
  const { controls, partial } = page;
  const control = controls.find(({ item }) => item.ref === ref);
  const own: Reached = control ?? { keys: keysOf(step) };
  const el = elementOf(ref);
  // A component without a rule that is too far down the page to be listed.
  const unlisted: Reached[] = partial ? [{ keys: [] }] : [];

  if (action === "press") {
    const buttons = pressedBy(step, control?.item);
    const owners = buttons.map((button) => ownersOf(button, step, page));
    if (!owners.length || owners.includes(undefined)) return undefined;
    const pressed = owners.flatMap((each) => each ?? []);
    const used = controls.filter((each) => pressed.includes(each));
    return [own, ...pressed, ...used.flatMap((each) => changedWith(each, page))];
  }
  if (!el) return [own];
  if (component === "trigger-menu") {
    // It writes into the field it sits on, also as it opens, when it types the trigger.
    // When the page does not say which field that is, it may be any of them.
    const fields = controls.filter(({ item }) => TEXT_FIELDS.has(item.component));
    const sharing = fields.filter((field) => field.el === el);
    return [own, ...(sharing.length ? sharing : [...fields, ...unlisted])];
  }
  if (/^(setOpen|open|close)$/.test(action)) return [own];
  const inside = LEAVES_CONTENT.has(component)
    ? []
    : controls.filter((each) => each.el !== el && el.contains(each.el ?? null) && !opens(each.item));
  const hasOthers =
    !LEAVES_CONTENT.has(component) &&
    [...el.querySelectorAll(BUTTONS)].some((button) => !button.getAttribute("data-slot")?.startsWith(`${component}-`));
  return [own, ...inside, ...(hasOthers ? unlisted : []), ...(control ? changedWith(control, page) : [])];
}

type Verdict = {
  permission: AgentPermission;
  /** The components it is about, to notice when a name changes while a person decides. */
  about: string;
  /** Nobody can tell yet which control the step ends on. */
  unsure?: boolean;
};

function judge(step: AgentAction, policy: AgentPolicy, page: Page): Verdict {
  const reached = reachedBy(step, page);
  if (reached) {
    const counted = reached.filter(({ keys, aside }) => !aside || keys.some((key) => policy.rules[key]));
    const permission = strictest(counted.flatMap(({ keys }) => permissionsOf(keys, policy)));
    return { permission, about: reached.flatMap(({ keys }) => keys).join("\n") };
  }
  // It may end on any control, so the strictest choice in the policy counts.
  const permission = strictest([policy.default, ...Object.values(policy.rules)]);
  return { permission, about: "", unsure: true };
}

/**
 * Turns a policy into the `allow` callback for `createAgent`. Allow runs the step,
 * Deny refuses it, and Ask hands it to `ask`, such as `createAgentConfirm().ask`.
 * A step that reaches other controls, like a press inside a dialog, gets the
 * strictest answer among them. While the page cannot tell which control a press
 * ends on, as in a closed dialog, the strictest choice in the policy counts, and a
 * refusal throws an error that tells the agent to open it first.
 * A step on a control marked with `data-agent-confirm` goes to `ask` even when the
 * policy allows it. Without `ask`, those steps are refused. Pass a function to
 * read the current policy at each step.
 */
export function allowFromPolicy(
  policy: AgentPolicy | (() => AgentPolicy),
  {
    ask,
  }: {
    /** Asks a person about one step; resolves true to run it. */
    ask?: (step: AgentAction, context: AllowContext) => boolean | Promise<boolean>;
  } = {},
) {
  const read = () => (typeof policy === "function" ? policy() : policy);

  const look = (step: AgentAction): Verdict | Promise<Verdict> => {
    const current = read();
    const about = agentPermissionKey(step);
    if (strictest([current.default, ...Object.values(current.rules)]) === "allow") return { permission: "allow", about };
    if (strictest(permissionsOf([about], current)) === "deny") return { permission: "deny", about };
    const page = readControls();
    if (!page.partial) return judge(step, current, page);
    return completeControls(page, step.ref, current).then((whole) => judge(step, read(), whole));
  };

  const answer = (step: AgentAction, context: AllowContext, verdict: Verdict): boolean | Promise<boolean> => {
    const { permission, about, unsure } = verdict;
    if (permission === "deny") {
      if (!unsure) return false;
      const name = step.label ?? step.component;
      throw new Error(
        `The app cannot tell which control a press in "${name}" (${step.ref}) ends on. Open it first, then press again or use the button's own name.`,
      );
    }
    if (permission === "allow" && step.confirm === undefined) return true;
    if (!ask) return false;
    const reply = ask(step, context);
    if (typeof reply === "boolean") return reply;
    return reply.then(async (allowed) => {
      if (!allowed) return false;
      // The page and the policy may have changed while the person decided. The
      // bridge does not ask again, so a control with another name gets its own question.
      const now = await look(step);
      if (now.permission !== "deny" && now.about === about) return true;
      return answer({ ...step, label: labelOf(step) }, context, now);
    });
  };

  return (step: AgentAction, context: AllowContext): boolean | Promise<boolean> => {
    const verdict = look(step);
    return verdict instanceof Promise
      ? verdict.then((whole) => answer(step, context, whole))
      : answer(step, context, verdict);
  };
}

type Row = {
  key: string;
  /** Every key its rule may be under, the one above first. */
  keys: string[];
  component: string;
  label?: string;
  actions: string[];
  /** Every component behind the row is marked, so Allow can never apply. */
  marked: boolean;
};

type PageView = { rows: Row[]; more: number };

function readPage(agent: AgentPermissionsBridge, container: Element | null | undefined): PageView {
  const rows = new Map<string, Row>();
  let more = 0;
  for (const item of agent.snapshot()) {
    // A disabled component comes without `actions`, whatever its type says.
    const { ref, component, label, actions = [], confirm } = item;
    if (component === "more" && ref === "more") more = item.more ?? 0;
    if (item.offPage || !(actions.length || item.disabled)) continue;
    if (container && !container.contains(elementOf(ref))) continue;
    const keys = keysOf(item);
    const [key] = keys;
    const twin = rows.get(key);
    rows.set(key, {
      key,
      keys: [...new Set([...(twin?.keys ?? []), ...keys])],
      component,
      label,
      actions: [...new Set([...(twin?.actions ?? []), ...actions])],
      marked: Boolean(confirm) && (twin?.marked ?? true),
    });
  }
  return { rows: [...rows.values()], more: container ? 0 : more };
}

const REFRESH_MS = 250;

/** The page's components as the agent lists them, kept current while the panel is mounted. */
function usePageView(agent: AgentPermissionsProps["agent"], within: AgentPermissionsProps["within"]) {
  const [view, setView] = useState<PageView | null>(null);
  const latest = useRef({ agent, within });
  latest.current = { agent, within };
  const readAgain = useRef(() => {});
  // An inline function is new on every render; only a different bridge starts over.
  const bridge = typeof agent === "function" ? null : agent;

  // biome-ignore lint/correctness/useExhaustiveDependencies: a different bridge has to be subscribed to
  useEffect(() => {
    const source = latest.current.agent;
    const current = typeof source === "function" ? source() : source;
    let shown = "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    const read = () => {
      timer = undefined;
      const { within: scope } = latest.current;
      const next = readPage(current, typeof scope === "function" ? scope() : scope);
      const signature = JSON.stringify(next);
      if (signature === shown) return;
      shown = signature;
      setView(next);
    };
    const schedule = (delay = REFRESH_MS) => {
      timer ??= setTimeout(read, delay);
    };
    // After this commit's other effects, so controls mounted with the panel are there.
    schedule(0);
    readAgain.current = () => schedule();
    const stop = current.subscribe(() => schedule());
    const observer = new MutationObserver(() => schedule());
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ["aria-label", "data-agent-confirm", "data-agent-hidden", "hidden"],
    });
    return () => {
      readAgain.current = () => {};
      clearTimeout(timer);
      stop();
      observer.disconnect();
    };
  }, [bridge]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another area has to be read again
  useEffect(() => readAgain.current(), [within]);

  return view;
}

type PermissionState = {
  fallback: AgentPermission;
  allowed: string[];
  asks: string[];
  denied: string[];
};

const agentPermissionsPrimitive = definePrimitive({
  name: "agent-permissions",
  options: { fallback: "string", allowed: "list", asks: "list", denied: "list" },
  // Names the agent already lists, so it can plan around a refusal.
  controlled: ["fallback", "allowed", "asks", "denied"],
  state: ({ fallback, allowed, asks, denied }: PermissionState) => ({
    fallback,
    allowed,
    asks,
    denied,
  }),
  sync: ({ fallback, allowed, asks, denied }: PermissionState) => ({
    fallback,
    allowed,
    asks,
    denied,
  }),
  api: () => ({}),
  slots: (slot) => ({ root: slot({}) }),
  // Nothing to call: an agent that could choose would widen its own access.
  agent: { actions: [] },
});

const { Root: PermissionsRoot } = createParts(agentPermissionsPrimitive, { root: "section" });

const PERMISSIONS: readonly AgentPermission[] = ["allow", "ask", "deny"];
const OPEN_POLICY: AgentPolicy = { default: "ask", rules: {} };

/** `number-input` and `setValue` as words: "number input" and "set value". */
const words = (name: string) =>
  name
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll("-", " ")
    .toLowerCase();
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function PermissionControl({
  value,
  inherited,
  marked,
  sound,
  label,
  t,
  onPick,
}: {
  value: AgentPermission;
  inherited?: boolean;
  marked?: boolean;
  sound: boolean;
  label: string;
  t: (key: AgentPermission) => string;
  onPick: (value: AgentPermission) => void;
}) {
  return (
    <SegmentedControl<AgentPermission>
      size="sm"
      sound={sound}
      aria-label={label}
      value={value}
      onValueChange={(next, details) => {
        // The controls are hidden from agents. This holds if one gets here anyway.
        if (details.source === "agent") details.cancel();
        else if (next) onPick(next);
      }}
      data-inherited={inherited ? "" : undefined}
      className="group/permission"
    >
      {PERMISSIONS.map((permission) => (
        <SegmentedControlItem
          key={permission}
          value={permission}
          disabled={marked && permission === "allow"}
          className={cn(
            // A choice of its own reads stronger than one that follows Everything else.
            "group-data-[inherited]/permission:data-[checked]:text-muted-foreground",
            // In dark the selected item is a lighter grey, where plain red text is too hard to read.
            permission === "deny" && [
              "data-[checked]:text-destructive group-data-[inherited]/permission:data-[checked]:text-destructive/80",
              "dark:data-[checked]:text-[color:color-mix(in_oklab,var(--destructive)_75%,var(--foreground))]",
              "dark:group-data-[inherited]/permission:data-[checked]:text-[color:color-mix(in_oklab,var(--destructive)_75%,var(--foreground))]/90",
            ],
          )}
        >
          {t(permission)}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

export type AgentPermissionsProps = Omit<ComponentProps<"section">, "children"> & {
  /** The bridge whose components to list, or a function that returns it when it is made in the browser on first use. A long page lists its first 100 components. The count of the rest can be a little high, because it includes the panel and components that have left the page. */
  agent: AgentPermissionsBridge | (() => AgentPermissionsBridge);
  /** Controlled policy. The panel only edits it: `allowFromPolicy(policy, { ask })` turns it into the `allow` callback for `createAgent`, where `ask` asks a person, such as `createAgentConfirm().ask`. Pass `() => policy` to follow later changes. */
  policy?: AgentPolicy;
  /** Uncontrolled initial policy. Reset returns to it, also when `policy` is controlled. Default: ask for everything */
  defaultPolicy?: AgentPolicy;
  /** Callback fired with the whole new policy when a person changes it. */
  onPolicyChange?: (policy: AgentPolicy) => void;
  /** Lists only the components inside this element. Default: the whole page */
  within?: Element | null | (() => Element | null);
  /** Play the tick sound when a person picks a permission, and the click sound on Reset. Default: false */
  sound?: boolean;
  /** Localized accessible and visible label overrides. */
  labels?: Partial<typeof agentPermissionsMessages>;
};

/**
 * Panel where a person decides what an agent may do on the page. It lists the
 * components the agent can use, each with Allow, Ask, or Deny, and one choice for
 * everything else. Give the policy to `allowFromPolicy` to enforce it.
 */
export function AgentPermissions({
  agent,
  policy: controlledPolicy,
  defaultPolicy = OPEN_POLICY,
  onPolicyChange,
  within,
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: AgentPermissionsProps) {
  const t = useMessages("agent-permissions", agentPermissionsMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const headingId = useId();
  const view = usePageView(agent, within);
  const [initial] = useState(defaultPolicy);
  const [ownPolicy, setOwnPolicy] = useState(defaultPolicy);
  const policy = controlledPolicy ?? ownPolicy;

  const change = (next: AgentPolicy) => {
    if (!controlledPolicy) setOwnPolicy(next);
    onPolicyChange?.(next);
  };

  const rows = view?.rows;
  const effective = (row: Row) => {
    const chosen = strictest(permissionsOf(row.keys, policy));
    return row.marked && chosen === "allow" ? "ask" : chosen;
  };
  const nameOf = (row: Row) => row.label || sentence(words(row.component));

  // biome-ignore lint/correctness/useExhaustiveDependencies: both helpers only read `policy`
  const shared = useMemo(() => {
    const named = (permission: AgentPermission) =>
      (rows ?? []).filter((row) => effective(row) === permission).map(nameOf);
    return { allowed: named("allow"), asks: named("ask"), denied: named("deny") };
  }, [rows, policy]);

  const atStart =
    policy.default === initial.default &&
    Object.keys(policy.rules).length === Object.keys(initial.rules).length &&
    Object.entries(initial.rules).every(([key, permission]) => policy.rules[key] === permission);

  return (
    <PermissionsRoot
      {...props}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : headingId}
      fallback={policy.default}
      {...shared}
      className={cn(
        "flex w-full max-w-md flex-col overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-xs",
        className,
      )}
    >
      <div className="flex min-h-12 items-center justify-between gap-2 border-b border-border/75 py-2 pr-2 pl-4">
        <span id={headingId} className="text-sm font-semibold tracking-tight">
          {t("heading")}
        </span>
        <div data-agent-hidden="">
          <Button
            variant="ghost"
            size="sm"
            sound={sound}
            disabled={atStart}
            focusableWhenDisabled
            onClick={(_event, { source }) => {
              if (source !== "agent") change(initial);
            }}
          >
            {t("reset")}
          </Button>
        </div>
      </div>

      {/* Every choice belongs to the person: the agent never sees these controls. */}
      <ScrollArea
        data-agent-hidden=""
        fade="vertical"
        className="flex min-h-20 flex-1 flex-col"
      >
        {rows?.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-muted-foreground">
            {t("empty")}
          </div>
        ) : null}
        <ScrollAreaViewport
          role="group"
          aria-labelledby={headingId}
          className="h-auto max-h-80 min-h-0 flex-1"
        >
          <ScrollAreaContent>
            <ul className="flex flex-col py-1.5">
              <AnimatePresence initial={false}>
                {rows?.map((row) => {
                  const name = nameOf(row);
                  const details = [
                    row.label ? sentence(words(row.component)) : null,
                    row.actions.map(words).join(", "),
                    row.marked ? t("alwaysAsks") : null,
                  ].filter(Boolean);
                  return (
                    <motion.li
                      key={row.key}
                      data-slot="agent-permissions-row"
                      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.12 } }}
                      transition={swap}
                      className="flex items-center gap-3 py-2 pr-3 pl-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm leading-5 font-medium" title={name}>
                          {name}
                        </p>
                        <p
                          className="truncate text-xs leading-4 text-muted-foreground"
                          title={details.join(" · ")}
                        >
                          {details.join(" · ")}
                        </p>
                      </div>
                      <PermissionControl
                        value={effective(row)}
                        inherited={!row.keys.some((key) => key in policy.rules)}
                        marked={row.marked}
                        sound={sound}
                        label={t("control", { label: name })}
                        t={t}
                        onPick={(permission) =>
                          change({
                            ...policy,
                            rules: {
                              ...policy.rules,
                              ...Object.fromEntries(row.keys.map((key) => [key, permission])),
                            },
                          })
                        }
                      />
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
            {view?.more ? (
              <p className="px-4 pb-3 text-sm text-muted-foreground">
                {t("more", { count: view.more })}
              </p>
            ) : null}
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar orientation="vertical">
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
      </ScrollArea>

      <div
        data-agent-hidden=""
        className="flex items-center gap-3 border-t border-border/75 bg-surface-2/60 py-2.5 pr-3 pl-4"
      >
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{t("everythingElse")}</span>
        <PermissionControl
          value={policy.default}
          sound={sound}
          label={t("controlElse")}
          t={t}
          onPick={(permission) => change({ ...policy, default: permission })}
        />
      </div>
    </PermissionsRoot>
  );
}
