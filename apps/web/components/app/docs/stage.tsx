"use client";

import { Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { type ComponentProps, Fragment, type ReactNode, type Ref, useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { SpeedQuickToggle } from "@/components/app/chrome/speed-control";
import { SiteTooltip } from "@/components/app/chrome/site-tooltip";
import { cn } from "@/lib/utils";

/** A small round control on a stage. */
export const STAGE_TOOL =
  "grid h-8 min-w-8 cursor-pointer place-items-center rounded-full text-ink-3 transition-colors hover:bg-surface-3/60 hover:text-foreground pointer-coarse:h-10 pointer-coarse:min-w-10";

export function StageButton({ label, ...props }: { label: string } & ComponentProps<"button">) {
  return (
    <SiteTooltip content={label} side="bottom">
      <button type="button" aria-label={label} className={STAGE_TOOL} {...props} />
    </SiteTooltip>
  );
}

/**
 * A component on its own, with nothing around it but room. It can run in slow
 * motion, start again, and fill the window, where it keeps the state it had.
 */
export function Stage({ ref, children, className }: {
  /** The element the component is drawn in. */
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
  className?: string;
}) {
  const t = useTranslations("Docs.stage");
  const [round, setRound] = useState(0);
  const [full, setFull] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!full) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      // A component that used Escape itself, to close its own menu, keeps the window.
      if (event.key === "Escape" && !event.defaultPrevented) setFull(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      root.style.overflow = before;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [full]);

  return (
    <div
      ref={frame}
      className={cn(
        "relative flex rounded-[20px] bg-card",
        className,
        // Over the header, and under what a component opens over the page (z-40 and up, at the end of the body).
        full && "fixed inset-0 z-40 m-0 overflow-auto rounded-none bg-background",
      )}
    >
      <div className={cn("absolute top-3 right-3 z-10 flex", full && "fixed")}>
        <SpeedQuickToggle className={STAGE_TOOL} />
        <StageButton label={t("replay")} onClick={() => setRound(round + 1)}>
          <RotateCcw aria-hidden="true" className="size-4" />
        </StageButton>
        <StageButton label={full ? t("back") : t("full")} aria-expanded={full} onClick={() => setFull(!full)}>
          {full ? <Minimize2 aria-hidden="true" className="size-4" /> : <Maximize2 aria-hidden="true" className="size-4" />}
        </StageButton>
      </div>
      {/* Clipped at the sides only: what reaches out of a component there would make the whole page scroll. */}
      <div ref={ref} className="flex min-h-84 w-full min-w-0 items-center justify-center overflow-x-clip px-4 py-16 md:min-h-100 md:px-5">
        {/* A new key mounts it again, so an entrance can be watched once more. */}
        <Fragment key={round}>{children}</Fragment>
      </div>
    </div>
  );
}
