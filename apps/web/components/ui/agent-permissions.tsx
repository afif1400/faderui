"use client";

import { definePrimitive } from "@ui-sdk/core";
import type { AgentAction, createAgent } from "@ui-sdk/react/agent";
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
  /** Choices for single components, by `agentPermissionKey`, like `{ "select:Region": "deny" }`. */
  rules: Record<string, AgentPermission>;
};

type Agent = ReturnType<typeof createAgent>;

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

/**
 * Turns a policy into the `allow` callback for `createAgent`. Allow runs the step,
 * Deny refuses it, and Ask hands it to `ask`, such as `createAgentConfirm().ask`.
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
  return (step: AgentAction, context: AllowContext): boolean | Promise<boolean> => {
    const { default: fallback, rules } = typeof policy === "function" ? policy() : policy;
    const permission = rules[agentPermissionKey(step)] ?? fallback;
    // Written so that an unknown value, as from old storage, refuses the step.
    if (permission !== "allow" && permission !== "ask") return false;
    if (permission === "allow" && step.confirm === undefined) return true;
    return ask ? ask(step, context) : false;
  };
}

type Row = {
  key: string;
  component: string;
  label?: string;
  actions: string[];
  /** Every component behind the row is marked, so Allow can never apply. */
  marked: boolean;
};

type PageView = { rows: Row[]; more: number };

function readPage(agent: Agent, container: Element | null | undefined): PageView {
  const rows = new Map<string, Row>();
  let more = 0;
  for (const item of agent.snapshot()) {
    // A disabled component comes without `actions`, whatever its type says.
    const { ref, component, label, actions = [], confirm } = item;
    if (component === "more" && ref === "more") more = item.more ?? 0;
    if (item.offPage || !(actions.length || item.disabled)) continue;
    if (container && !container.contains(elementOf(ref))) continue;
    const key = agentPermissionKey({ component, label });
    const twin = rows.get(key);
    rows.set(key, {
      key,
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
function usePageView(agent: Agent | (() => Agent), within: AgentPermissionsProps["within"]) {
  const [view, setView] = useState<PageView | null>(null);
  const latest = useRef({ agent, within });
  latest.current = { agent, within };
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
    const stop = current.subscribe(() => schedule());
    const observer = new MutationObserver(() => schedule());
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ["aria-label", "data-agent-confirm", "data-agent-hidden", "hidden"],
    });
    return () => {
      clearTimeout(timer);
      stop();
      observer.disconnect();
    };
  }, [bridge]);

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
            permission === "deny" &&
              "data-[checked]:text-destructive group-data-[inherited]/permission:data-[checked]:text-destructive/80",
          )}
        >
          {t(permission)}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

export type AgentPermissionsProps = Omit<ComponentProps<"section">, "children"> & {
  /** The bridge whose components to list, or a function that returns it when it is made in the browser on first use. */
  agent: Agent | (() => Agent);
  /** Controlled policy. */
  policy?: AgentPolicy;
  /** Uncontrolled initial policy. Reset returns to it, also when `policy` is controlled. Default: ask for everything */
  defaultPolicy?: AgentPolicy;
  /** Callback fired with the whole new policy when a person changes it. */
  onPolicyChange?: (policy: AgentPolicy) => void;
  /** Lists only the components inside this element. Default: the whole page */
  within?: Element | null | (() => Element | null);
  /** Play the tick sound when a permission changes. Default: false */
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
    const chosen = policy.rules[row.key] ?? policy.default;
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
                        inherited={!(row.key in policy.rules)}
                        marked={row.marked}
                        sound={sound}
                        label={t("control", { label: name })}
                        t={t}
                        onPick={(permission) =>
                          change({
                            ...policy,
                            rules: { ...policy.rules, [row.key]: permission },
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
