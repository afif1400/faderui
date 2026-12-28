"use client";

import { useInView } from "motion/react";
import { type CSSProperties, type FocusEvent, type PointerEvent, type RefObject, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { CopyButton } from "@/components/app/docs/copy-button";
import { cells, type LibraryCell } from "@/components/previews/cells";
import { componentPath } from "@/lib/component-paths";
import { installCommand } from "@/lib/install-command";
import { codeName } from "@/lib/library-groups";
import { Link } from "@/lib/navigation";
import type { ComponentEntry } from "@/lib/registry";
import { cn } from "@/lib/utils";

/**
 * How large a small version is drawn: as large as it may be, or as large as the
 * room lets it. One that runs into the bottom edge only has to fit its width.
 * Null until it is there to measure.
 */
function useScale(room: RefObject<HTMLElement | null>, stage: RefObject<HTMLElement | null>, { most, edge, ready }: { most: number; edge?: boolean; ready: boolean }) {
  const [scale, setScale] = useState<number | null>(null);
  useLayoutEffect(() => {
    const [box, el] = [room.current, stage.current];
    if (!ready || !box || !el) return;
    const measure = () => {
      if (!el.offsetHeight) return;
      const width = Math.max(el.offsetWidth, ...Array.from(el.children, (child) => (child as HTMLElement).offsetWidth || 0));
      const side = Math.max(24, box.clientWidth * 0.12);
      const high = edge ? most : (box.clientHeight - 28) / el.offsetHeight;
      setScale(Math.min(most, (box.clientWidth - side) / width, high));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(el);
    return () => observer.disconnect();
  }, [room, stage, most, edge, ready]);
  return scale;
}

/**
 * Whether the component in a cell can be used now. It can while a mouse is over
 * the cell or the keyboard is in it. The rest of the time it is out of the way:
 * a finger that scrolls the page past it changes nothing, and Tab goes from name
 * to name.
 */
function useLive() {
  const [over, setOver] = useState(false);
  const [inside, setInside] = useState(false);
  const cell = useRef<HTMLLIElement>(null);
  return {
    live: over || inside,
    handlers: {
      ref: cell,
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType === "mouse") setOver(true);
      },
      onPointerLeave: (event: PointerEvent) => {
        if (!event.buttons) return setOver(false);
        // Still dragging, a slider for one: it stays in use until the button is up.
        window.addEventListener("pointerup", () => setOver(cell.current?.matches(":hover") ?? false), { once: true });
      },
      // A tap focuses the name as well. If that woke the component, the finger would
      // come up on another element than it went down on, and the link would get no click.
      onFocus: (event: FocusEvent) => {
        const inPopup = !event.currentTarget.contains(event.target);
        setInside(inPopup || event.target.matches(":focus-visible"));
      },
      onBlur: (event: FocusEvent) => setInside(event.currentTarget.contains(event.relatedTarget)),
    },
  };
}

function Stage({ Component, width = 290, zoom = 1, edge, phone, live }: LibraryCell & { live: boolean }) {
  const room = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  // Ready before it comes into sight, and then it stays.
  const near = useInView(room, { once: true, margin: "1000px 0px" });
  const scale = useScale(room, stage, { most: zoom, edge, ready: near });
  return (
    <div
      ref={room}
      className={cn(
        // Only the component itself takes the pointer: a press beside it opens its page.
        "pointer-events-none relative z-[1] flex min-h-0 flex-1 justify-center overflow-hidden",
        "[&_:is([data-slot],a,button,input,label,[tabindex]):not(.pointer-events-none)]:pointer-events-auto",
        edge ? "items-start pt-7" : "items-center pb-3",
      )}
    >
      {near ? (
        <div
          ref={stage}
          inert={!live}
          style={{ "--cell-width": `${width}px`, transform: `scale(${scale ?? 1})` } as CSSProperties}
          className={cn(
            "flex w-(--cell-width) shrink-0 justify-center transition-opacity duration-300",
            // Beside another one it is laid out narrower, not drawn smaller.
            phone === "half" && "max-md:w-46",
            edge && "origin-top",
            scale === null && "opacity-0",
          )}
        >
          <Component />
        </div>
      ) : null}
    </div>
  );
}

/** One component of a sheet: its name in code, itself at work, and its install command on hover. */
export function Cell({ category, item, className }: { category: string; item: ComponentEntry; className?: string }) {
  const t = useTranslations("Library.cell");
  const { live, handlers } = useLive();
  const small = cells[item.slug];
  return (
    <li
      {...handlers}
      className={cn(
        "group/cell relative flex flex-col border-r border-b border-border transition-colors duration-200 hover:bg-card md:col-span-1 md:h-59",
        small?.phone === "half" ? "h-43" : small?.phone === "low" ? "col-span-2 h-36" : "col-span-2 h-57",
        className,
      )}
    >
      <Link
        href={componentPath(category, item.slug)}
        prefetch={false}
        className="block shrink-0 truncate px-3 pt-3 font-mono text-xs tracking-[-0.02em] text-ink-3 transition-colors after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring group-hover/cell:text-foreground md:px-5 md:pt-4.5 md:text-[13px]"
      >
        <span aria-hidden="true">{"<"}</span>
        {codeName(item.slug)}
        <span aria-hidden="true">{" />"}</span>
      </Link>
      <CopyButton
        text={installCommand(item.slug)}
        ariaLabel={t("copyInstall", { name: item.name })}
        className="absolute top-2.5 right-3 z-[2] size-8 border-transparent bg-transparent opacity-0 group-hover/cell:opacity-100 hover:bg-surface-2 focus-visible:opacity-100 pointer-coarse:hidden"
      />
      {small ? <Stage {...small} live={live && !small.still} /> : null}
    </li>
  );
}
