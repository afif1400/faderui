"use client";

import { Maximize2, Minimize2, RotateCcw } from "lucide-react";
import {
  createContext,
  Fragment,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTranslations } from "use-intl";
import { cn } from "@/lib/utils";

type Expand = {
  stageId: string;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
  toggleRef: React.RefObject<HTMLButtonElement | null>;
  replayKey: number;
  replay: () => void;
};

// The preview toolbar's 32 px control, matching SpeedQuickToggle: a circle while only
// the icon shows, a pill once its label shows from the sm breakpoint.
const TOOL_CLASS =
  "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
// From sm up these were 36 px wide; on touch screens the circle keeps that hit area.
const ICON_ONLY_CLASS =
  "relative w-8 sm:any-pointer-coarse:before:absolute sm:any-pointer-coarse:before:-inset-x-0.75 sm:any-pointer-coarse:before:-inset-y-px";
const LABELLED_CLASS = "w-8 sm:w-auto sm:px-3.5";

const ExpandContext = createContext<Expand | null>(null);

function useExpand() {
  const ctx = useContext(ExpandContext);
  if (!ctx) throw new Error("Use the preview expand parts only inside a PreviewExpand.");
  return ctx;
}

/**
 * Lets the preview stage expand to fill the app window (not the system full
 * screen). Wraps one preview card; the toggles sit in the stage's toolbar.
 */
export function PreviewExpand({
  stageId,
  children,
}: {
  stageId: string;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const replay = () => setReplayKey((key) => key + 1);
  return (
    <ExpandContext.Provider
      value={{ stageId, expanded, setExpanded, toggleRef, replayKey, replay }}
    >
      {children}
    </ExpandContext.Provider>
  );
}

/** Button in the stage's toolbar that expands the preview. */
export function PreviewExpandToggle({ className, label }: { className?: string; label?: string }) {
  const t = useTranslations("Docs.previewExpand");
  const { stageId, expanded, setExpanded, toggleRef } = useExpand();
  return (
    <button
      ref={toggleRef}
      type="button"
      onClick={() => setExpanded(true)}
      aria-label={t("expand")}
      aria-expanded={expanded}
      aria-controls={stageId}
      title={t("expand")}
      className={cn(TOOL_CLASS, label ? LABELLED_CLASS : ICON_ONLY_CLASS, className)}
    >
      <Maximize2 aria-hidden="true" className="size-3.5" />
      {label ? <span className="hidden sm:inline">{label}</span> : null}
    </button>
  );
}

/**
 * Button beside the expand toggle that remounts the demo, so entrance
 * animations can be watched again.
 */
export function PreviewReplayToggle({ className, label }: { className?: string; label?: string }) {
  const t = useTranslations("Docs.previewExpand");
  const { replay } = useExpand();
  return (
    <button
      type="button"
      onClick={replay}
      aria-label={t("replay")}
      title={t("replay")}
      className={cn(TOOL_CLASS, label ? LABELLED_CLASS : ICON_ONLY_CLASS, className)}
    >
      <RotateCcw aria-hidden="true" className="size-3.5" />
      {label ? <span className="hidden sm:inline">{label}</span> : null}
    </button>
  );
}

/**
 * The preview stage. Expanded, it becomes a fixed layer over the whole app
 * window that paints the page background; the demo stays mounted, so it
 * keeps its state either way.
 */
export function PreviewExpandStage({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const { stageId, expanded, setExpanded, toggleRef, replayKey, replay } =
    useExpand();
  const t = useTranslations("Docs.previewExpand");
  const exitRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!expanded) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    exitRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      // A demo that used Escape itself (closing its own tooltip or menu)
      // keeps the preview open.
      if (e.key === "Escape" && !e.defaultPrevented) setExpanded(false);
    };
    document.addEventListener("keydown", onKey);
    const toggle = toggleRef.current;
    return () => {
      root.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      toggle?.focus({ preventScroll: true });
    };
  }, [expanded, setExpanded, toggleRef]);

  return (
    <div
      id={stageId}
      data-expanded={expanded || undefined}
      className={cn(
        className,
        expanded &&
          "fixed inset-0 z-[100] min-h-0 overflow-auto bg-background p-6 py-16",
      )}
    >
      {expanded ? (
        <div className="absolute top-4 right-4 flex gap-2">
          <button
            type="button"
            onClick={replay}
            aria-label={t("replay")}
            title={t("replay")}
            className={cn(TOOL_CLASS, ICON_ONLY_CLASS)}
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
          </button>
          <button
            ref={exitRef}
            type="button"
            onClick={() => setExpanded(false)}
            aria-label={t("exit")}
            title={t("exitTitle")}
            className={cn(TOOL_CLASS, ICON_ONLY_CLASS)}
          >
            <Minimize2 aria-hidden="true" className="size-3.5" />
          </button>
        </div>
      ) : null}
      {/* A new key remounts the demo, replaying its entrance. */}
      <Fragment key={replayKey}>{children}</Fragment>
    </div>
  );
}
