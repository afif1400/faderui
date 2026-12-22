"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Ban, Check, CheckCheck, Clock3, Wrench } from "lucide-react";
import { AnimatePresence, animate, type HTMLMotionProps, LayoutGroup, motion, useIsPresent } from "motion/react";
import { type ComponentProps, type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useMotionPresets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Default English labels for ToolApproval. */
export const toolApprovalMessages = {
  title: "Run {tool}?",
  argsLabel: "Arguments for {tool}",
  noArgs: "No arguments",
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
  allowOnce: "Allow once",
  alwaysAllow: "Always allow",
  deny: "Deny",
  back: "Back",
  reasonLabel: "Reason for denying, optional",
  reasonPlaceholder: "Why not? (optional)",
  allowedOnce: "Allowed once",
  alwaysAllowed: "Always allowed",
  denied: "Denied",
  expired: "Expired",
  expiredNote: "Nobody answered in time, so it did not run.",
  saidAllowedOnce: "{tool} allowed once",
  saidAlwaysAllowed: "{tool} always allowed",
  saidDenied: "{tool} denied",
  saidExpired: "The request to run {tool} expired",
  notRecorded: "Your answer did not go through. Try again.",
};

/** A person's answer to the request. */
export type ToolApprovalDecision = "allow-once" | "always-allow" | "deny";

/** How much harm the tool can do; shown in words and as one, two or three bars. */
export type ToolApprovalRisk = "low" | "medium" | "high";

/** Where the request is, as an agent reads it. */
export type ToolApprovalStatus = "pending" | "allowed-once" | "always-allowed" | "denied" | "expired";

const STATUS_OF: Record<ToolApprovalDecision, ToolApprovalStatus> = {
  "allow-once": "allowed-once",
  "always-allow": "always-allowed",
  deny: "denied",
};

type ApprovalPrimitiveOptions = {
  tool: string;
  args: unknown;
  risk: ToolApprovalRisk;
  status: ToolApprovalStatus;
  reason: string | null;
};

const read = (options: ApprovalPrimitiveOptions) => ({
  tool: options.tool,
  args: options.args ?? null,
  risk: options.risk,
  status: options.status,
  reason: options.reason ?? null,
});

const toolApprovalPrimitive = definePrimitive({
  name: "tool-approval",
  options: { tool: "string", args: "value", risk: "string", status: "string", reason: "string" },
  // What would run, how risky it is, and where the request stands.
  controlled: ["tool", "args", "risk", "status", "reason"],
  state: read,
  sync: read,
  api: () => ({}),
  slots: (slot) => ({
    root: slot({ role: "group" }),
  }),
  // Nothing to call, and no prop to add anything: an agent that could answer
  // would approve its own request.
  agent: { actions: [] },
});

const { Root: ApprovalRoot } = createParts(toolApprovalPrimitive, { root: "div" });

// A request that appears under a moving pointer could take a press meant for
// the conversation, so presses in its first moments are not answers.
const SETTLE_MS = 400;
const MAX_VALUE = 240;

/** Small text in a status colour, leaned toward the foreground so it stays readable on its tint. */
const RISK_STYLE: Record<ToolApprovalRisk, { bars: number; pill: string; bar: string }> = {
  low: {
    bars: 1,
    pill: "bg-foreground/6 text-muted-foreground",
    bar: "bg-foreground/55",
  },
  medium: {
    bars: 2,
    pill: "bg-warning/14 text-[color-mix(in_oklab,var(--warning)_45%,var(--foreground))]",
    bar: "bg-[color-mix(in_oklab,var(--warning)_80%,var(--foreground))]",
  },
  high: {
    bars: 3,
    pill: "bg-destructive/12 text-[color-mix(in_oklab,var(--destructive)_75%,var(--foreground))]",
    bar: "bg-destructive",
  },
};

/** A part that stops taking presses and focus the moment it starts to leave. */
function Leaving(props: HTMLMotionProps<"div">) {
  const present = useIsPresent();
  return <motion.div {...props} inert={!present} />;
}

function formatValue(value: unknown) {
  const text = typeof value === "string" ? value : (JSON.stringify(value) ?? String(value));
  return text.length > MAX_VALUE ? `${text.slice(0, MAX_VALUE)}…` : text;
}

function Args({ args, label, empty }: { args: unknown; label: string; empty: string }) {
  if (args === undefined || args === null) return null;
  const plain = typeof args !== "object" || Array.isArray(args);
  const entries = plain ? [] : Object.entries(args as Record<string, unknown>);
  if (!plain && entries.length === 0) {
    return <p className="text-xs text-muted-foreground">{empty}</p>;
  }
  return (
    <div className="@container rounded-lg border border-border/70 bg-surface-2/45 px-3 py-2.5">
      <p className="sr-only">{label}</p>
      {plain ? (
        <p className="font-mono text-[12px] leading-relaxed text-foreground [overflow-wrap:anywhere]">
          {formatValue(args)}
        </p>
      ) : (
        <dl className="grid grid-cols-1 gap-x-4 gap-y-0.5 font-mono @xs:grid-cols-[minmax(0,auto)_minmax(0,1fr)] @xs:gap-y-1.5 text-[12px] leading-relaxed">
          {entries.map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="max-w-32 truncate text-muted-foreground">{key}</dt>
              <dd className="mb-1.5 min-w-0 text-foreground [overflow-wrap:anywhere] last:mb-0 @xs:mb-0">{formatValue(value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function RiskPill({ risk, text }: { risk: ToolApprovalRisk; text: string }) {
  const style = RISK_STYLE[risk];
  return (
    <span
      data-risk={risk}
      className={cn("inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full pr-2.5 pl-2 text-[11.5px] font-medium", style.pill)}
    >
      {/* Three bars, filled by level: the level reads without the colour. */}
      <span aria-hidden="true" className="inline-flex h-2.5 items-end gap-[2px]">
        {[1, 2, 3].map((level) => (
          <span
            key={level}
            className={cn("w-[3px] rounded-full", level <= style.bars ? style.bar : "bg-current opacity-25")}
            style={{ height: `${4 + level * 2}px` }}
          />
        ))}
      </span>
      {text}
    </span>
  );
}

/** Keeps the card's height gliding when its content changes size at once. */
function useGlide(box: React.RefObject<HTMLDivElement | null>, inner: React.RefObject<HTMLDivElement | null>, key: string, off: boolean, transition: object) {
  const height = useRef(0);
  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    height.current = el.offsetHeight;
    const observer = new ResizeObserver(() => {
      if (!box.current?.style.height) height.current = el.offsetHeight;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [box, inner]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per content change
  useLayoutEffect(() => {
    const frame = box.current;
    const el = inner.current;
    if (!frame || !el) return;
    const from = height.current;
    const to = el.offsetHeight;
    height.current = to;
    if (off || !from || Math.abs(from - to) < 1) return;
    frame.style.height = `${from}px`;
    frame.style.overflow = "hidden";
    const run = animate(frame, { height: [from, to] }, transition);
    const release = () => {
      frame.style.height = "";
      frame.style.overflow = "";
    };
    run.then(release);
    return () => {
      run.stop();
      release();
    };
  }, [key]);
}

export type ToolApprovalProps = Omit<ComponentProps<"div">, "children"> & {
  /** Name of the tool the agent asks to run, such as `run_sql`. */
  tool: string;
  /** What running it would do, in plain words. */
  description?: ReactNode;
  /** The arguments it would run with; an object shows as a list of names and values. */
  args?: unknown;
  /** How much harm the tool can do. Default: "medium" */
  risk?: ToolApprovalRisk;
  /** The answer when the app holds it: a decision, or `null` while waiting. Leave it out to let the card keep the answer itself. */
  decision?: ToolApprovalDecision | null;
  /** The reason given with a denial, shown in the decided state. */
  reason?: string;
  /** The request timed out and can no longer be answered. Default: false */
  expired?: boolean;
  /** Receives the person's answer and the optional reason for a denial. Return `false`, throw or reject when it did not go through. Without it no answer buttons are shown. */
  onDecide?: (decision: ToolApprovalDecision, details: { reason?: string }) => unknown;
  /** Offer Always allow beside Allow once. Default: true */
  alwaysAllow?: boolean;
  /** Ask for an optional reason before a denial. Default: true */
  askReason?: boolean;
  /** Localized visible and accessible label overrides. */
  labels?: Partial<typeof toolApprovalMessages>;
};

/**
 * A request inside the chat to run a tool: what will run, its arguments as
 * names and values, a risk level in words and bars, and Allow once, Always
 * allow or Deny with an optional reason. The answer goes to the app and the
 * card folds into one line. Expired and already-answered requests show the
 * same line. An agent reads the request and where it stands, and can never
 * answer it.
 */
export function ToolApproval({
  tool,
  description,
  args,
  risk = "medium",
  decision: decisionProp,
  reason: reasonProp,
  expired = false,
  onDecide,
  alwaysAllow = true,
  askReason = true,
  labels,
  className,
  ...props
}: ToolApprovalProps) {
  const t = useMessages("tool-approval", toolApprovalMessages, labels);
  const { reduced, layout, swap } = useMotionPresets();
  const uid = useId();
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const reasonRef = useRef<HTMLInputElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  const [own, setOwn] = useState<{ decision: ToolApprovalDecision; reason?: string } | null>(null);
  const [denying, setDenying] = useState(false);
  const [draft, setDraft] = useState("");
  const [failed, setFailed] = useState(false);
  const [said, setSaid] = useState("");

  const controlled = decisionProp !== undefined;
  const decision = controlled ? decisionProp : (own?.decision ?? null);
  const reason = (controlled ? reasonProp : own?.reason ?? reasonProp)?.trim() || undefined;
  const status: ToolApprovalStatus = decision ? STATUS_OF[decision] : expired ? "expired" : "pending";
  const open = status === "pending";

  useGlide(box, inner, `${status}-${denying}-${failed}`, reduced, layout);

  // Each new state is said once; the first render is not news.
  const lastStatus = useRef(status);
  useEffect(() => {
    if (lastStatus.current === status) return;
    lastStatus.current = status;
    const key =
      status === "allowed-once"
        ? "saidAllowedOnce"
        : status === "always-allowed"
          ? "saidAlwaysAllowed"
          : status === "denied"
            ? "saidDenied"
            : status === "expired"
              ? "saidExpired"
              : null;
    setSaid(key ? t(key, { tool }) : "");
  }, [status, t, tool]);

  // Focus follows the swap: into the reason field, and back to Deny after it.
  const returning = useRef(false);
  useEffect(() => {
    if (denying) reasonRef.current?.focus();
    else if (returning.current) {
      returning.current = false;
      buttonsRef.current?.querySelector("button")?.focus();
    }
  }, [denying]);
  const back = () => {
    returning.current = true;
    setDenying(false);
  };

  const answer = async (choice: ToolApprovalDecision, source?: string) => {
    // The answer belongs to the person: a press from an agent, or one in the
    // card's first moments, is not an answer.
    if (source === "agent" || !open || !onDecide || performance.now() - shownAt.current < SETTLE_MS) return;
    if (choice === "deny" && askReason && !denying) {
      setFailed(false);
      setDenying(true);
      return;
    }
    const given = choice === "deny" ? draft.trim() || undefined : undefined;
    setFailed(false);
    let ok = true;
    try {
      ok = (await onDecide(choice, { reason: given })) !== false;
    } catch {
      ok = false;
    }
    if (!ok) {
      // The alert below says so, once each time.
      setFailed(true);
      return;
    }
    setDenying(false);
    if (!controlled) setOwn({ decision: choice, reason: given });
  };

  const decidedLabel =
    status === "allowed-once"
      ? t("allowedOnce")
      : status === "always-allowed"
        ? t("alwaysAllowed")
        : status === "denied"
          ? t("denied")
          : t("expired");
  const DecidedIcon = status === "allowed-once" ? Check : status === "always-allowed" ? CheckCheck : status === "denied" ? Ban : Clock3;
  const layoutKey = (choice: ToolApprovalDecision) => (reduced ? undefined : `${uid}-${choice}`);
  const fade = { duration: reduced ? 0.12 : 0.2, ease: EASE_OUT };

  return (
    <ApprovalRoot
      {...props}
      tool={tool}
      args={args ?? null}
      risk={risk}
      status={status}
      reason={status === "denied" ? (reason ?? null) : null}
      aria-labelledby={titleId}
      data-status={status}
      className={cn("w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs", className)}
    >
      <div ref={box}>
        <div ref={inner}>
          <LayoutGroup id={uid}>
            <AnimatePresence initial={false} mode="popLayout">
              {open ? (
                <Leaving
                  key="open"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12, ease: EASE_OUT } }}
                  transition={fade}
                  className="flex flex-col gap-3 p-3.5 sm:p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                    <div className="flex min-w-0 flex-[1_1_15rem] items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 text-foreground"
                      >
                        <Wrench className="size-3.5" />
                      </span>
                      <div className="min-w-0 flex-1 self-center">
                        <p id={titleId} className="text-sm leading-5 font-medium text-foreground [overflow-wrap:anywhere]">
                          {t("title", { tool })}
                        </p>
                        {description ? (
                          <p className="mt-0.5 text-[13px] leading-5 text-pretty text-muted-foreground">{description}</p>
                        ) : null}
                      </div>
                    </div>
                    <RiskPill risk={risk} text={t(risk)} />
                  </div>
                  <Args args={args} label={t("argsLabel", { tool })} empty={t("noArgs")} />
                  {onDecide ? (
                    // The answer belongs to the person: the agent never sees these buttons.
                    <div data-agent-hidden="" className="flex flex-col gap-2">
                      <AnimatePresence initial={false} mode="popLayout">
                        {denying ? (
                          <Leaving
                            key="reason"
                            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, transition: { duration: 0.1 } }}
                            transition={swap}
                          >
                          <form
                            className="flex flex-wrap items-center gap-2"
                            onSubmit={(event) => {
                              event.preventDefault();
                              void answer("deny");
                            }}
                          >
                            <input
                              ref={reasonRef}
                              value={draft}
                              onChange={(event) => setDraft(event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key !== "Escape") return;
                                event.preventDefault();
                                back();
                              }}
                              aria-label={t("reasonLabel")}
                              placeholder={t("reasonPlaceholder")}
                              maxLength={280}
                              className="h-9 min-w-0 flex-[1_1_12rem] rounded-full border border-border bg-background px-4 text-sm text-foreground outline-none placeholder:text-ink-3 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/15"
                            />
                            <div className="ml-auto flex shrink-0 items-center gap-2">
                              <Button variant="ghost" onClick={back}>
                                {t("back")}
                              </Button>
                              <Button variant="destructive" onClick={(_event, { source }) => answer("deny", source)}>
                                <motion.span layoutId={layoutKey("deny")} transition={layout}>
                                  {t("deny")}
                                </motion.span>
                              </Button>
                            </div>
                          </form>
                          </Leaving>
                        ) : (
                          <Leaving
                            key="buttons"
                            ref={buttonsRef}
                            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, transition: { duration: 0.1 } }}
                            transition={swap}
                            className="@container"
                          >
                            <div className="flex flex-col gap-2 @sm:flex-row @sm:items-center">
                            <Button variant="outline" onClick={(_event, { source }) => answer("deny", source)}>
                              {askReason ? (
                                t("deny")
                              ) : (
                                <motion.span layoutId={layoutKey("deny")} transition={layout}>
                                  {t("deny")}
                                </motion.span>
                              )}
                            </Button>
                            <div className="flex flex-col gap-2 @sm:ml-auto @sm:flex-row @sm:items-center">
                              {alwaysAllow ? (
                                <Button variant="outline" onClick={(_event, { source }) => answer("always-allow", source)}>
                                  <motion.span layoutId={layoutKey("always-allow")} transition={layout}>
                                    {t("alwaysAllow")}
                                  </motion.span>
                                </Button>
                              ) : null}
                              <Button onClick={(_event, { source }) => answer("allow-once", source)}>
                                <motion.span layoutId={layoutKey("allow-once")} transition={layout}>
                                  {t("allowOnce")}
                                </motion.span>
                              </Button>
                            </div>
                            </div>
                          </Leaving>
                        )}
                      </AnimatePresence>
                      {failed ? (
                        <p role="alert" className="text-xs text-[color-mix(in_oklab,var(--destructive)_75%,var(--foreground))]">
                          {t("notRecorded")}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </Leaving>
              ) : (
                <Leaving
                  key="decided"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={fade}
                  className="flex flex-col gap-1 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full",
                        status === "denied"
                          ? "bg-destructive/12 text-[color-mix(in_oklab,var(--destructive)_75%,var(--foreground))]"
                          : status === "expired"
                            ? "bg-foreground/7 text-muted-foreground"
                            : "bg-success/14 text-[color-mix(in_oklab,var(--success)_82%,var(--foreground))]",
                      )}
                    >
                      <DecidedIcon className="size-3" strokeWidth={2.5} />
                    </span>
                    <motion.span
                      layoutId={decision ? layoutKey(decision) : undefined}
                      transition={layout}
                      className="text-[13px] font-medium text-foreground"
                    >
                      {decidedLabel}
                    </motion.span>
                    <span id={titleId} className="min-w-0 truncate font-mono text-[12px] text-muted-foreground">
                      <span className="sr-only">{t("title", { tool })} </span>
                      <span aria-hidden="true">{tool}</span>
                    </span>
                    <span className="ml-auto">
                      <RiskPill risk={risk} text={t(risk)} />
                    </span>
                  </div>
                  {status === "denied" && reason ? (
                    <p className="pl-7.5 text-[13px] leading-5 text-pretty text-muted-foreground [overflow-wrap:anywhere]">“{reason}”</p>
                  ) : null}
                  {status === "expired" ? <p className="pl-7.5 text-[13px] leading-5 text-muted-foreground">{t("expiredNote")}</p> : null}
                </Leaving>
              )}
            </AnimatePresence>
          </LayoutGroup>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {said}
      </span>
    </ApprovalRoot>
  );
}
