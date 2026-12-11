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

// The 11px control shape. The visible label is the first word of the
// accessible name, so speech input can say what it sees.
const ICON_BUTTON_CLASS =
  "inline-flex h-[34px] min-w-[34px] shrink-0 items-center justify-center gap-1.5 rounded-[11px] border border-border bg-card px-2 text-[13px] font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-3";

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
      className={cn(ICON_BUTTON_CLASS, className)}
    >
      <Maximize2 aria-hidden="true" className="size-4" />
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
      className={cn(ICON_BUTTON_CLASS, className)}
    >
      <RotateCcw aria-hidden="true" className="size-4" />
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
            className={ICON_BUTTON_CLASS}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
          </button>
          <button
            ref={exitRef}
            type="button"
            onClick={() => setExpanded(false)}
            aria-label={t("exit")}
            title={t("exitTitle")}
            className={ICON_BUTTON_CLASS}
          >
            <Minimize2 aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}
      {/* A new key remounts the demo, replaying its entrance. */}
      <Fragment key={replayKey}>{children}</Fragment>
    </div>
  );
}
