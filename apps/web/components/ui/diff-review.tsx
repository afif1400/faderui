"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Check, ChevronsUpDown, FileCode2, Undo2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ComponentProps, Fragment, memo, useEffect, useMemo, useRef, useState } from "react";
import { useMessages } from "@/lib/i18n";
import { CHIP, KEY } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { confirmSound } from "@/lib/sounds/confirm";
import { dismissSound } from "@/lib/sounds/dismiss";
import { cn } from "@/lib/utils";

/** Default English labels for DiffReview. */
export const diffReviewMessages = {
  label: "Review changes",
  filesOne: "1 file changed",
  filesMany: "{count} files changed",
  added: "+{count}",
  removed: "−{count}",
  addedLabel: "{count} lines added",
  removedLabel: "{count} lines removed",
  progress: "{decided} of {total} changes reviewed",
  decided: "All {total} reviewed: {accepted} accepted, {rejected} rejected",
  noChanges: "No changes",
  accept: "Accept",
  reject: "Reject",
  acceptAll: "Accept all",
  rejectAll: "Reject all",
  undo: "Undo",
  undoLast: "Undo last decision",
  acceptHunk: "Accept change {index} in {path}",
  rejectHunk: "Reject change {index} in {path}",
  undoHunk: "Undo decision on change {index} in {path}",
  hunkLabel: "Change {index} of {total} in {path}",
  codeLabel: "Code in {path}",
  accepted: "Accepted",
  rejected: "Rejected",
  addedLine: "Added:",
  removedLine: "Removed:",
  unchangedOne: "1 unchanged line",
  unchangedMany: "{count} unchanged lines",
  showUnchanged: "Show {lines}",
  announceAccepted: "Change {index} in {path} accepted",
  announceRejected: "Change {index} in {path} rejected",
  announcePending: "Change {index} in {path} undecided again",
  announceManyAccepted: "{count} changes accepted",
  announceManyRejected: "{count} changes rejected",
  announceManyPending: "{count} changes undecided again",
  announceMixed: "{count} decisions changed",
};

/** One file to review: its text before and after the change. */
export type DiffReviewFile = {
  /** Shown in the file header and used in each change's id. */
  path: string;
  /** The file as it was. Use an empty string for a new file. */
  before: string;
  /** The file as the change leaves it. Use an empty string for a deleted file. */
  after: string;
};

/** What was decided for a change. A change with no entry is still undecided. */
export type DiffReviewDecision = "accepted" | "rejected";

/** Decisions by change id, such as `src/store.ts#2`. */
export type DiffReviewDecisions = Record<string, DiffReviewDecision>;

/** Why the decisions changed. */
export type DiffReviewChangeDetails = {
  /** What was asked: one change, all undecided changes, the last decision undone, or one change back to undecided. */
  action: "accept" | "reject" | "acceptAll" | "rejectAll" | "undo" | "reset";
  /** The change it was about, for one-change actions. */
  hunk?: string;
  /** `agent` when an allowed agent asked. */
  source: "person" | "agent";
};

/** A change as an agent reads it. */
export type DiffReviewHunkEntry = {
  id: string;
  /** Lines it covers in the old and the new file, like `12-18`. */
  oldLines: string;
  newLines: string;
  added: number;
  removed: number;
  decision: DiffReviewDecision | "pending";
};

/** A file as an agent reads it. */
export type DiffReviewFileEntry = {
  path: string;
  added: number;
  removed: number;
  hunks: DiffReviewHunkEntry[];
};

/** Totals as an agent reads them. */
export type DiffReviewCounts = {
  files: number;
  added: number;
  removed: number;
  hunks: number;
  accepted: number;
  rejected: number;
  pending: number;
};

// ---------------------------------------------------------------------------
// Diff
// ---------------------------------------------------------------------------

type Edit = 0 | 1 | 2; // same, removed, added
type Step = [Edit, number, number]; // kind, index in a, index in b

/** Past this many edits the middle of a file is shown as one rewrite instead of being matched line by line. */
const MAX_EDITS = 1200;

/**
 * Shortest edit script between two sequences of ids (Myers). The shared start
 * and end are matched first; if the rest needs more than `cap` edits it is
 * treated as removed and added whole, so a large rewrite never stalls.
 */
function diffIds(a: Int32Array, b: Int32Array, cap: number): Step[] {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const steps: Step[] = [];
  for (let i = 0; i < start; i++) steps.push([0, i, i]);
  const middle = myers(a.subarray(start, endA), b.subarray(start, endB), cap);
  if (middle) {
    for (const [kind, x, y] of middle) steps.push([kind, x + start, y + start]);
  } else {
    for (let x = start; x < endA; x++) steps.push([1, x, -1]);
    for (let y = start; y < endB; y++) steps.push([2, -1, y]);
  }
  for (let i = 0; i < a.length - endA; i++) steps.push([0, endA + i, endB + i]);
  return steps;
}

function myers(a: Int32Array, b: Int32Array, cap: number): Step[] | null {
  const n = a.length;
  const m = b.length;
  if (n === 0) return Array.from({ length: m }, (_, y): Step => [2, -1, y]);
  if (m === 0) return Array.from({ length: n }, (_, x): Step => [1, x, -1]);
  const max = n + m;
  const offset = max + 1;
  const v = new Int32Array(2 * max + 3);
  // Each round keeps only the slice it can read back, so memory grows with the edits, not the file.
  const trace: Int32Array[] = [];
  for (let d = 0; d <= Math.min(max, cap); d++) {
    trace.push(v.slice(offset - d - 1, offset + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1]) ? v[offset + k + 1] : v[offset + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) return walkBack(trace, n, m);
    }
  }
  return null;
}

function walkBack(trace: Int32Array[], n: number, m: number): Step[] {
  const steps: Step[] = [];
  let x = n;
  let y = m;
  for (let d = trace.length - 1; d > 0; d--) {
    const row = trace[d];
    const at = (k: number) => row[k + d + 1];
    const k = x - y;
    const down = k === -d || (k !== d && at(k - 1) < at(k + 1));
    const prevK = down ? k + 1 : k - 1;
    const prevX = at(prevK);
    const prevY = prevX - prevK;
    const midX = down ? prevX : prevX + 1;
    while (x > midX) {
      steps.push([0, x - 1, y - 1]);
      x--;
      y--;
    }
    steps.push(down ? [2, -1, prevY] : [1, prevX, -1]);
    x = prevX;
    y = prevY;
  }
  while (x > 0 && y > 0) {
    steps.push([0, x - 1, y - 1]);
    x--;
    y--;
  }
  return steps.reverse();
}

/** Lines a hunk covers in one side, like `12-18`, or `none` for a side with no lines. */
const span = (start: number, end: number) => (start ? `${start}-${end}` : "none");
/** The `-start,count` half of a hunk header; a side with no lines reads `0,0`. */
const header = (start: number, end: number) => (start ? `${start},${end - start + 1}` : "0,0");

const toIds = (items: string[], table: Map<string, number>) => {
  const ids = new Int32Array(items.length);
  items.forEach((item, index) => {
    let id = table.get(item);
    if (id === undefined) {
      id = table.size;
      table.set(item, id);
    }
    ids[index] = id;
  });
  return ids;
};

const splitLines = (text: string) => {
  if (!text) return [];
  const lines = text.split(/\r?\n/);
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
};

type Segment = { text: string; changed: boolean };

/** Lines this long are marked whole rather than word by word. */
const MAX_WORDS = 400;

type Marks = { left: Segment[]; right: Segment[]; alike: number };

/** Marks the words that differ between a removed line and the added line that replaced it, and how alike they are. */
function markWords(before: string, after: string): Marks | undefined {
  const pattern = /\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu;
  const a = before.match(pattern) ?? [];
  const b = after.match(pattern) ?? [];
  if (a.length > MAX_WORDS || b.length > MAX_WORDS) return undefined;
  const table = new Map<string, number>();
  const steps = diffIds(toIds(a, table), toIds(b, table), 200);
  const left: Segment[] = [];
  const right: Segment[] = [];
  let same = 0;
  const push = (list: Segment[], text: string, changed: boolean) => {
    const last = list[list.length - 1];
    if (last && last.changed === changed) last.text += text;
    else list.push({ text, changed });
  };
  for (const [kind, x, y] of steps) {
    if (kind === 0) {
      same += a[x].length;
      push(left, a[x], false);
      push(right, b[y], false);
    } else if (kind === 1) push(left, a[x], true);
    else push(right, b[y], true);
  }
  // Mostly rewritten: marking nearly every word helps no one.
  const alike = same / Math.max(before.length, after.length, 1);
  return alike < 0.35 ? undefined : { left, right, alike };
}

/** Runs longer than this pair their lines in order, without looking for the closest match. */
const MAX_PAIRED = 40;

type Row = { kind: Edit; old?: number; new?: number; text: string; marks?: Segment[] };

type Hunk = {
  type: "hunk";
  id: string;
  index: number;
  rows: Row[];
  oldStart: number;
  oldEnd: number;
  newStart: number;
  newEnd: number;
  added: number;
  removed: number;
};

type Fold = { type: "fold"; id: string; rows: Row[] };

type Parsed = { path: string; key: string; added: number; removed: number; blocks: (Hunk | Fold)[]; hunks: Hunk[] };

/** Unchanged lines shown around each change. */
const CONTEXT = 3;

function parseFile(file: DiffReviewFile, key: string): Parsed {
  const before = splitLines(file.before);
  const after = splitLines(file.after);
  const table = new Map<string, number>();
  const steps = diffIds(toIds(before, table), toIds(after, table), MAX_EDITS);
  const rows: Row[] = steps.map(([kind, x, y]) =>
    kind === 0
      ? { kind, old: x + 1, new: y + 1, text: after[y] }
      : kind === 1
        ? { kind, old: x + 1, text: before[x] }
        : { kind, new: y + 1, text: after[y] },
  );

  // Pair each run of removed lines with the added run after it, for word marks. When one run is
  // longer, a line looks as far ahead as the extra lines allow and takes the one most like it.
  for (let i = 0; i < rows.length; ) {
    if (rows[i].kind !== 1) {
      i++;
      continue;
    }
    let j = i;
    while (j < rows.length && rows[j].kind === 1) j++;
    let k = j;
    while (k < rows.length && rows[k].kind === 2) k++;
    const removedRun = j - i;
    const addedRun = k - j;
    const extra = Math.max(removedRun, addedRun) > MAX_PAIRED ? 0 : addedRun - removedRun;
    let free = 0;
    for (let p = 0; p < removedRun; p++) {
      let best: { marks: Marks; at: number } | undefined;
      const last = Math.min(addedRun - 1, p + Math.max(0, extra));
      for (let q = Math.max(free, p + Math.min(0, extra)); q <= last; q++) {
        const marks = markWords(rows[i + p].text, rows[j + q].text);
        if (marks && (!best || marks.alike > best.marks.alike)) best = { marks, at: q };
      }
      if (!best) continue;
      rows[i + p].marks = best.marks.left;
      rows[j + best.at].marks = best.marks.right;
      free = best.at + 1;
    }
    i = k;
  }

  // Changes closer than two contexts apart share a hunk.
  const spans: [number, number][] = [];
  rows.forEach((row, index) => {
    if (row.kind === 0) return;
    const last = spans[spans.length - 1];
    if (last && index - last[1] <= CONTEXT * 2 + 1) last[1] = index;
    else spans.push([index, index]);
  });

  const blocks: (Hunk | Fold)[] = [];
  const hunks: Hunk[] = [];
  let cursor = 0;
  let added = 0;
  let removed = 0;
  spans.forEach(([first, last], index) => {
    const from = Math.max(cursor, first - CONTEXT);
    const to = Math.min(rows.length - 1, last + CONTEXT);
    if (from > cursor) blocks.push({ type: "fold", id: `${key}:fold:${cursor}`, rows: rows.slice(cursor, from) });
    const slice = rows.slice(from, to + 1);
    const hunk: Hunk = {
      type: "hunk",
      id: `${key}#${index + 1}`,
      index: index + 1,
      rows: slice,
      oldStart: slice.find((row) => row.old !== undefined)?.old ?? 0,
      oldEnd: [...slice].reverse().find((row) => row.old !== undefined)?.old ?? 0,
      newStart: slice.find((row) => row.new !== undefined)?.new ?? 0,
      newEnd: [...slice].reverse().find((row) => row.new !== undefined)?.new ?? 0,
      added: slice.filter((row) => row.kind === 2).length,
      removed: slice.filter((row) => row.kind === 1).length,
    };
    added += hunk.added;
    removed += hunk.removed;
    blocks.push(hunk);
    hunks.push(hunk);
    cursor = to + 1;
  });
  if (spans.length && cursor < rows.length) {
    blocks.push({ type: "fold", id: `${key}:fold:${cursor}`, rows: rows.slice(cursor) });
  }
  return { path: file.path, key, added, removed, blocks, hunks };
}

// ---------------------------------------------------------------------------
// Agent entry
// ---------------------------------------------------------------------------

type Action = DiffReviewChangeDetails["action"];
type Request = (action: Action, hunk?: string) => DiffReviewDecisions | string;

type ReviewOptions = {
  files?: DiffReviewFileEntry[];
  counts?: DiffReviewCounts;
  decisions?: DiffReviewDecisions;
  canUndo?: boolean;
  disabled?: boolean;
  onRequest?: Request;
};

const EMPTY_COUNTS: DiffReviewCounts = { files: 0, added: 0, removed: 0, hunks: 0, accepted: 0, rejected: 0, pending: 0 };

const read = (options: ReviewOptions) => {
  const counts = options.counts ?? EMPTY_COUNTS;
  return {
    files: options.files ?? [],
    counts,
    decided: counts.hunks > 0 && counts.pending === 0,
    decisions: options.decisions ?? {},
    canUndo: Boolean(options.canUndo),
    disabled: Boolean(options.disabled),
  };
};

const sameDecisions = (a: DiffReviewDecisions, b: DiffReviewDecisions) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) if (a[key] !== b[key]) return false;
  return true;
};

/** How long an agent's step waits for the app to pass the new decisions back. */
const ANSWER_MS = 250;

type AgentAction = "accept" | "reject" | "acceptAll" | "rejectAll" | "undo";

/**
 * The review with and without decisions for agents. By default an agent can
 * only read: an agent must not approve its own change. With
 * `allowAgentDecisions` it may accept, reject and undo, and is told when the
 * app does not take the decision.
 */
function defineReview(actions: AgentAction[]) {
  return definePrimitive({
    name: "diff-review",
    options: {
      files: "value",
      counts: "value",
      decisions: "value",
      canUndo: "boolean",
      disabled: "boolean",
      onRequest: "callback",
    },
    controlled: ["files", "counts", "decided", "canUndo", "disabled"],
    state: (options: ReviewOptions) => ({ ...read(options), pending: false }),
    sync: read,
    api: (context) => {
      let waiting: { timer: ReturnType<typeof setTimeout>; stop: () => void } | undefined;
      context.onDestroy(() => waiting?.stop());

      const ask = (action: Action, hunk?: string) => {
        if (context.store.get().disabled) throw new Error("Diff review is disabled.");
        if (context.store.get().pending) throw new Error("Diff review is still waiting for the app's last answer.");
        const answer = context.options().onRequest?.(action, hunk);
        if (answer === undefined) throw new Error("Diff review cannot decide here.");
        if (typeof answer === "string") throw new Error(answer);
        const took = () => sameDecisions(context.store.get().decisions, answer);
        if (took()) return Promise.resolve();
        // The app answers by passing new decisions, which arrive after a render.
        context.store.set({ pending: true });
        return new Promise<void>((resolve, reject) => {
          const started = Date.now();
          const finish = (error?: Error) => {
            if (waiting) clearTimeout(waiting.timer);
            waiting = undefined;
            context.store.set({ pending: false });
            if (error) reject(error);
            else resolve();
          };
          const check = () => {
            if (took()) return finish();
            if (Date.now() - started >= ANSWER_MS) {
              return finish(new Error(`The app did not take the ${action}${hunk ? ` of ${hunk}` : ""}; nothing changed.`));
            }
            waiting = { timer: setTimeout(check, 16), stop: () => finish(new Error("Diff review left the page.")) };
          };
          waiting = { timer: setTimeout(check, 0), stop: () => finish(new Error("Diff review left the page.")) };
        });
      };

      return {
        /** Accepts one change by its id, such as `src/store.ts#2`. */
        accept: (hunk: string) => ask("accept", hunk),
        /** Rejects one change by its id. */
        reject: (hunk: string) => ask("reject", hunk),
        /** Accepts every undecided change. */
        acceptAll: () => ask("acceptAll"),
        /** Rejects every undecided change. */
        rejectAll: () => ask("rejectAll"),
        /** Takes back the last decision, or the last Accept all or Reject all. */
        undo: () => ask("undo"),
      };
    },
    slots: (slot) => ({
      root: slot({
        role: "group",
        state: (state) => ({ decided: state.decided, counts: state.counts }),
        attrs: (state) => ({ "data-decided": state.decided ? "" : undefined }),
      }),
    }),
    agent: { actions },
  });
}

const readOnly = createParts(defineReview([]), { root: "div" });
const agentDecides = createParts(defineReview(["accept", "reject", "acceptAll", "rejectAll", "undo"]), { root: "div" });

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export type DiffReviewProps = Omit<ComponentProps<"div">, "children" | "onChange"> & {
  /** The files to review. Each is diffed here, with no dependency. */
  files: DiffReviewFile[];
  /** Decisions by change id, when the app owns them. */
  decisions?: DiffReviewDecisions;
  /** Decisions to start with when the component owns them. Default: {} */
  defaultDecisions?: DiffReviewDecisions;
  /** Called with every new set of decisions and why it changed. */
  onDecisionsChange?: (decisions: DiffReviewDecisions, details: DiffReviewChangeDetails) => void;
  /** Lets an agent accept, reject and undo. Leave off so an agent cannot approve its own change. Default: false */
  allowAgentDecisions?: boolean;
  /** Turns every decision off, for people and agents. Default: false */
  disabled?: boolean;
  /** Plays a quiet sound on accept and reject. Default: false */
  sound?: boolean;
  /** Localized label overrides. */
  labels?: Partial<typeof diffReviewMessages>;
};

// The status colours sit close to the 4.5:1 limit on a tint, so small text leans toward the foreground.
const ADDED_TEXT = "text-[color-mix(in_oklab,var(--success)_82%,var(--foreground))]";
const REMOVED_TEXT = "text-[color-mix(in_oklab,var(--destructive)_82%,var(--foreground))]";

const BUTTON =
  "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium select-none " +
  "transition-[background-color,border-color,color,scale,opacity] duration-150 ease-[var(--ease-fader-out)] " +
  "active:scale-(--press-scale) motion-reduce:active:scale-100 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring " +
  "disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100";
const OUTLINE = `text-foreground hover:border-border-strong hover:bg-surface-2 ${CHIP}`;
const PRIMARY = `border-transparent bg-primary text-primary-foreground hover:bg-primary/90 ${KEY}`;
const GHOST = "border-transparent bg-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground";

/**
 * Review card for a code change: a header per file with added and removed
 * counts, a unified diff with line numbers and changed words marked,
 * unchanged stretches folded, accept or reject per change and for all, a
 * clear decided state and undo. It diffs the before and after text itself.
 * Agents read every file, count and decision; they may decide only when
 * `allowAgentDecisions` is set.
 */
export function DiffReview({
  files,
  decisions: decisionsProp,
  defaultDecisions,
  onDecisionsChange,
  allowAgentDecisions = false,
  disabled = false,
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: DiffReviewProps) {
  const t = useMessages("diff-review", diffReviewMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const playAccept = useSound(confirmSound, { enabled: sound });
  const playReject = useSound(dismissSound, { enabled: sound });
  const label = ariaLabel ?? t("label");

  const parsed = useMemo(() => {
    const seen = new Map<string, number>();
    return files.map((file) => {
      const count = (seen.get(file.path) ?? 0) + 1;
      seen.set(file.path, count);
      return parseFile(file, count > 1 ? `${file.path} (${count})` : file.path);
    });
  }, [files]);
  const hunks = useMemo(() => parsed.flatMap((file) => file.hunks.map((hunk) => ({ file, hunk }))), [parsed]);

  const [inner, setInner] = useState<DiffReviewDecisions>(defaultDecisions ?? {});
  const controlled = decisionsProp !== undefined;
  const decisions = controlled ? decisionsProp : inner;
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [announcement, setAnnouncement] = useState("");

  // Each decision change keeps what came before, so Undo can put it back.
  const history = useRef<DiffReviewDecisions[]>([]);
  const previous = useRef(decisions);
  const [canUndo, setCanUndo] = useState(false);

  const decisionOf = (id: string) => decisions[id];
  const counts: DiffReviewCounts = {
    files: parsed.length,
    added: parsed.reduce((sum, file) => sum + file.added, 0),
    removed: parsed.reduce((sum, file) => sum + file.removed, 0),
    hunks: hunks.length,
    accepted: hunks.filter(({ hunk }) => decisionOf(hunk.id) === "accepted").length,
    rejected: hunks.filter(({ hunk }) => decisionOf(hunk.id) === "rejected").length,
    pending: hunks.filter(({ hunk }) => !decisionOf(hunk.id)).length,
  };
  const decided = counts.hunks > 0 && counts.pending === 0;


  useEffect(() => {
    const before = previous.current;
    if (sameDecisions(before, decisions)) return;
    previous.current = decisions;
    const top = history.current[history.current.length - 1];
    if (top && sameDecisions(top, decisions)) history.current.pop();
    else history.current.push(before);
    setCanUndo(history.current.length > 0);

    // Speak only what changed on the page, so a refused request is never announced.
    const changed = hunks.filter(({ hunk }) => before[hunk.id] !== decisions[hunk.id]);
    if (!changed.length) return;
    let text: string;
    if (changed.length === 1) {
      const { hunk, file } = changed[0];
      const now = decisions[hunk.id];
      const key = now === "accepted" ? "announceAccepted" : now === "rejected" ? "announceRejected" : "announcePending";
      text = t(key, { index: hunk.index, path: file.path });
    } else {
      const values = new Set(changed.map(({ hunk }) => decisions[hunk.id] ?? "pending"));
      const only = values.size === 1 ? [...values][0] : undefined;
      const key =
        only === "accepted"
          ? "announceManyAccepted"
          : only === "rejected"
            ? "announceManyRejected"
            : only === "pending"
              ? "announceManyPending"
              : "announceMixed";
      text = t(key, { count: changed.length });
    }
    const total = hunks.length;
    const accepted = hunks.filter(({ hunk }) => decisions[hunk.id] === "accepted").length;
    const rejected = hunks.filter(({ hunk }) => decisions[hunk.id] === "rejected").length;
    if (total > 0 && accepted + rejected === total) text += `. ${t("decided", { total, accepted, rejected })}`;
    setAnnouncement(text);
  }, [decisions, hunks, t]);

  /** Works out the decisions an action asks for, or why it cannot happen. */
  const plan = (action: Action, id?: string): DiffReviewDecisions | string => {
    if (action === "undo") {
      const top = history.current[history.current.length - 1];
      return top ?? "There is nothing to undo.";
    }
    if (action === "acceptAll" || action === "rejectAll") {
      const pending = hunks.filter(({ hunk }) => !decisions[hunk.id]);
      if (!pending.length) return "Every change is already decided.";
      const value: DiffReviewDecision = action === "acceptAll" ? "accepted" : "rejected";
      const next = { ...decisions };
      for (const { hunk } of pending) next[hunk.id] = value;
      return next;
    }
    const found = hunks.find(({ hunk }) => hunk.id === id);
    if (!found) {
      return `No change "${String(id)}". Changes: ${hunks.map(({ hunk }) => hunk.id).join(", ") || "none"}.`;
    }
    if (action === "reset") {
      if (!decisions[found.hunk.id]) return `Change ${found.hunk.id} is not decided yet.`;
      const next = { ...decisions };
      delete next[found.hunk.id];
      return next;
    }
    const value: DiffReviewDecision = action === "accept" ? "accepted" : "rejected";
    if (decisions[found.hunk.id] === value) return `Change ${found.hunk.id} is already ${value}.`;
    return { ...decisions, [found.hunk.id]: value };
  };

  const commit = (next: DiffReviewDecisions, details: DiffReviewChangeDetails) => {
    if (!controlled) setInner(next);
    onDecisionsChange?.(next, details);
    if (details.action === "accept" || details.action === "acceptAll") playAccept();
    else if (details.action === "reject" || details.action === "rejectAll") playReject();
  };

  const act = (action: Action, id?: string) => {
    if (disabled) return;
    const next = plan(action, id);
    if (typeof next === "string") return;
    commit(next, { action, hunk: id, source: "person" });
  };

  const onRequest: Request = (action, id) => {
    if (!allowAgentDecisions) return "An agent cannot decide on this change.";
    const next = plan(action, id);
    if (typeof next === "string") return next;
    commit(next, { action, hunk: id, source: "agent" });
    return next;
  };

  const fileEntries: DiffReviewFileEntry[] = parsed.map((file) => ({
    path: file.path,
    added: file.added,
    removed: file.removed,
    hunks: file.hunks.map((hunk) => ({
      id: hunk.id,
      oldLines: span(hunk.oldStart, hunk.oldEnd),
      newLines: span(hunk.newStart, hunk.newEnd),
      added: hunk.added,
      removed: hunk.removed,
      decision: decisions[hunk.id] ?? "pending",
    })),
  }));

  const parts = allowAgentDecisions ? agentDecides : readOnly;
  const total = counts.hunks;
  const progress = decided
    ? t("decided", { total, accepted: counts.accepted, rejected: counts.rejected })
    : total
      ? t("progress", { decided: counts.accepted + counts.rejected, total })
      : t("noChanges");

  return (
    <parts.Root
      {...props}
      files={fileEntries}
      counts={counts}
      decisions={decisions}
      canUndo={canUndo}
      disabled={disabled}
      onRequest={onRequest}
      aria-label={label}
      className={cn("flex w-full min-w-0 flex-col gap-3 text-sm text-foreground", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <span>{counts.files === 1 ? t("filesOne") : t("filesMany", { count: counts.files })}</span>
            <Counts added={counts.added} removed={counts.removed} t={t} />
          </div>
          <span
            className={cn(
              "flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground",
              decided && "text-foreground",
            )}
          >
            <AnimatePresence initial={false}>
              {decided ? (
                <motion.span
                  key="done"
                  aria-hidden="true"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={swap}
                  className="grid size-3.5 shrink-0 place-items-center rounded-full bg-success text-white"
                >
                  <Check className="size-2.5" strokeWidth={3} />
                </motion.span>
              ) : null}
            </AnimatePresence>
            <span className="truncate tabular-nums">{progress}</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || !canUndo}
            onClick={() => act("undo")}
            aria-label={t("undoLast")}
            className={cn(BUTTON, GHOST)}
          >
            <Undo2 aria-hidden="true" className="size-3.5" />
            {t("undo")}
          </button>
          <button
            type="button"
            disabled={disabled || counts.pending === 0}
            onClick={() => act("rejectAll")}
            className={cn(BUTTON, OUTLINE)}
          >
            {t("rejectAll")}
          </button>
          <button
            type="button"
            disabled={disabled || counts.pending === 0}
            onClick={() => act("acceptAll")}
            className={cn(BUTTON, PRIMARY)}
          >
            {t("acceptAll")}
          </button>
        </div>
      </div>

      {parsed.length === 0 ? (
        <p className="rounded-xl border border-border bg-card px-4 py-6 text-center text-muted-foreground">
          {t("noChanges")}
        </p>
      ) : null}

      {parsed.map((file) => {
        const fileDecided = file.hunks.length > 0 && file.hunks.every((hunk) => decisions[hunk.id]);
        const slash = file.path.lastIndexOf("/");
        return (
          <section
            key={file.key}
            aria-label={file.path}
            className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
          >
            <header className="flex min-w-0 items-center gap-2.5 border-b border-border bg-surface-2/60 px-3.5 py-2.5">
              <FileCode2 aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate font-mono text-xs">
                {slash > 0 ? <span className="text-muted-foreground">{file.path.slice(0, slash + 1)}</span> : null}
                <span className="font-medium">{slash > 0 ? file.path.slice(slash + 1) : file.path}</span>
              </span>
              {fileDecided ? (
                <Check aria-hidden="true" className="size-3.5 shrink-0 text-success" strokeWidth={2.5} />
              ) : null}
              <Counts added={file.added} removed={file.removed} t={t} />
              <Stat added={file.added} removed={file.removed} />
            </header>
            {file.hunks.length === 0 ? (
              <p className="px-4 py-4 text-xs text-muted-foreground">{t("noChanges")}</p>
            ) : (
              <div className="flex flex-col">
                  {file.blocks.map((block) =>
                    block.type === "fold" ? (
                      open.has(block.id) ? (
                        <Rows key={block.id} rows={block.rows} path={file.path} t={t} />
                      ) : (
                        <button
                          key={block.id}
                          type="button"
                          onClick={() => setOpen((current) => new Set(current).add(block.id))}
                          aria-label={t("showUnchanged", {
                            lines:
                              block.rows.length === 1 ? t("unchangedOne") : t("unchangedMany", { count: block.rows.length }),
                          })}
                          className={cn(
                            "flex h-8 w-full cursor-pointer items-center gap-2 border-t border-border bg-surface-2/40 px-3.5 text-xs text-muted-foreground first:border-t-0",
                            "transition-colors duration-150 hover:bg-surface-2 hover:text-foreground",
                            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                          )}
                        >
                          <ChevronsUpDown aria-hidden="true" className="size-3.5" />
                          {block.rows.length === 1 ? t("unchangedOne") : t("unchangedMany", { count: block.rows.length })}
                        </button>
                      )
                    ) : (
                      <HunkView
                        key={block.id}
                        hunk={block}
                        path={file.path}
                        total={file.hunks.length}
                        decision={decisions[block.id]}
                        disabled={disabled}
                        onAct={act}
                        t={t}
                      />
                    ),
                  )}
              </div>
            )}
          </section>
        );
      })}
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </parts.Root>
  );
}

type T = (key: keyof typeof diffReviewMessages, values?: Record<string, string | number>) => string;

function Counts({ added, removed, t }: { added: number; removed: number; t: T }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs tabular-nums">
      <span className={ADDED_TEXT} aria-hidden="true">
        {t("added", { count: added })}
      </span>
      <span className={REMOVED_TEXT} aria-hidden="true">
        {t("removed", { count: removed })}
      </span>
      <span className="sr-only">
        {t("addedLabel", { count: added })}, {t("removedLabel", { count: removed })}
      </span>
    </span>
  );
}

/** Five squares split between added and removed lines, so the balance of a change reads at a glance. */
function Stat({ added, removed }: { added: number; removed: number }) {
  const total = added + removed;
  const green = total ? Math.round((added / total) * 5) : 0;
  const red = total ? 5 - green : 0;
  return (
    <span aria-hidden="true" className="hidden shrink-0 gap-0.5 sm:inline-flex">
      {[0, 1, 2, 3, 4].map((index) => (
        <span
          key={index}
          className={cn(
            "size-2 rounded-[2px]",
            index < green ? "bg-success" : index < green + red ? "bg-destructive" : "bg-foreground/15",
          )}
        />
      ))}
    </span>
  );
}

function HunkView({
  hunk,
  path,
  total,
  decision,
  disabled,
  onAct,
  t,
}: {
  hunk: Hunk;
  path: string;
  total: number;
  decision?: DiffReviewDecision;
  disabled: boolean;
  onAct: (action: Action, id?: string) => void;
  t: T;
}) {
  const { reduced, swap } = useMotionPresets();
  const names = { index: hunk.index, path };
  const range = `@@ -${header(hunk.oldStart, hunk.oldEnd)} +${header(hunk.newStart, hunk.newEnd)} @@`;
  // The pressed button leaves with its group, so focus waits on the header row
  // and moves to the first button of the group that replaces it.
  const bar = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const press = (action: Action) => (event: { currentTarget: HTMLButtonElement }) => {
    refocus.current = event.currentTarget === document.activeElement;
    if (refocus.current) bar.current?.focus({ preventScroll: true });
    onAct(action, hunk.id);
  };
  const takeFocus = (element: HTMLButtonElement | null) => {
    if (element && refocus.current) {
      refocus.current = false;
      element.focus({ preventScroll: true });
    }
  };
  return (
    <fieldset
      aria-label={t("hunkLabel", { index: hunk.index, total, path })}
      data-decision={decision ?? "pending"}
      className={cn(
        "relative m-0 min-w-0 border-t border-border p-0 first:border-t-0",
        "before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:transition-colors before:duration-300",
        decision === "accepted" ? "before:bg-success" : decision === "rejected" ? "before:bg-muted-foreground/40" : "before:bg-transparent",
      )}
    >
      <div ref={bar} tabIndex={-1} className="flex min-w-0 items-center gap-3 bg-surface-2/40 py-1.5 ps-3.5 pe-2 outline-none">
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">{range}</span>
        <AnimatePresence mode="wait" initial={false}>
          {decision ? (
            <motion.span
              key="decided"
              className="flex shrink-0 items-center gap-1.5"
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: -8 }}
              transition={swap}
            >
              <span
                className={cn(
                  "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium",
                  decision === "accepted" ? cn("bg-success/12", ADDED_TEXT) : "bg-foreground/8 text-muted-foreground",
                )}
              >
                {decision === "accepted" ? (
                  <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                ) : (
                  <X aria-hidden="true" className="size-3" strokeWidth={3} />
                )}
                {t(decision)}
              </span>
              <button
                type="button"
                disabled={disabled}
                ref={takeFocus}
                onClick={press("reset")}
                aria-label={t("undoHunk", names)}
                className={cn(BUTTON, GHOST)}
              >
                <Undo2 aria-hidden="true" className="size-3.5" />
                {t("undo")}
              </button>
            </motion.span>
          ) : (
            <motion.span
              key="pending"
              className="flex shrink-0 items-center gap-1.5"
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: 8 }}
              transition={swap}
            >
              <button
                type="button"
                disabled={disabled}
                onClick={press("reject")}
                aria-label={t("rejectHunk", names)}
                className={cn(BUTTON, OUTLINE)}
              >
                <X aria-hidden="true" className="size-3.5" />
                {t("reject")}
              </button>
              <button
                type="button"
                disabled={disabled}
                ref={takeFocus}
                onClick={press("accept")}
                aria-label={t("acceptHunk", names)}
                className={cn(BUTTON, PRIMARY)}
              >
                <Check aria-hidden="true" className="size-3.5" />
                {t("accept")}
              </button>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <Rows rows={hunk.rows} path={path} t={t} className={cn("transition-opacity duration-300", decision === "rejected" && "opacity-45")} />
    </fieldset>
  );
}

/** Lines scroll sideways on their own, so long code never pushes the buttons off screen. */
// Rows never change once parsed, so a decision re-renders only the hunk headers, not every line.
const Rows = memo(function Rows({ rows, path, t, className }: { rows: Row[]; path: string; t: T; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // Code wider than the card takes focus, so the arrow keys can scroll it; code that fits adds no tab stop.
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => setScrolls(box.scrollWidth > box.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    // The code widens on its own when the mono font arrives.
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, []);
  return (
    // The ring is drawn over the box, since the pinned line numbers would cover an outline.
    <div
      className={cn(
        "relative after:pointer-events-none after:absolute after:inset-0 after:border-2 after:border-ring after:opacity-0 has-focus-visible:after:opacity-100",
        className,
      )}
    >
      <div
        ref={ref}
        {...(scrolls ? { role: "group", tabIndex: 0, "aria-label": t("codeLabel", { path }) } : {})}
        className="overflow-x-auto outline-none"
      >
        <div className="min-w-max font-mono text-xs leading-5">
          {rows.map((row) => (
            <Line key={`${row.old}:${row.new}`} row={row} t={t} />
          ))}
        </div>
      </div>
    </div>
  );
});

function Line({ row, t }: { row: Row; t: T }) {
  return (
    <div
      className={cn(
        "flex",
        row.kind === 2 && "bg-success/10",
        row.kind === 1 && "bg-destructive/10",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "sticky left-0 flex shrink-0 bg-card text-end text-muted-foreground tabular-nums select-none",
        )}
      >
        <span className={cn("w-10 pe-2", row.kind === 1 && "bg-destructive/10")}>{row.old ?? ""}</span>
        <span className={cn("w-10 pe-2", row.kind === 2 && "bg-success/10")}>{row.new ?? ""}</span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "w-5 shrink-0 text-center select-none",
          row.kind === 2 ? ADDED_TEXT : row.kind === 1 ? REMOVED_TEXT : "text-transparent",
        )}
      >
        {row.kind === 2 ? "+" : row.kind === 1 ? "−" : " "}
      </span>
      <span className="pe-4 whitespace-pre">
        {row.kind === 2 ? <span className="sr-only">{t("addedLine")} </span> : null}
        {row.kind === 1 ? <span className="sr-only">{t("removedLine")} </span> : null}
        {row.marks
          ? row.marks.map((segment, index) =>
              segment.changed ? (
                <mark
                  // Segments are fixed for a given line; their order is their identity.
                  // biome-ignore lint/suspicious/noArrayIndexKey: segments never reorder
                  key={index}
                  className={cn(
                    "rounded-[3px] text-inherit",
                    row.kind === 2 ? "bg-success/25" : "bg-destructive/25",
                  )}
                >
                  {segment.text}
                </mark>
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: segments never reorder
                <Fragment key={index}>{segment.text}</Fragment>
              ),
            )
          : row.text || " "}
      </span>
    </div>
  );
}
