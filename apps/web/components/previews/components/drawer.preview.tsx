"use client";

import { useState } from "react";
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";

const SIDES = ["bottom", "right", "left", "top"] as const;
type Side = (typeof SIDES)[number];

export function DrawerPreview() {
  const [side, setSide] = useState<Side>("bottom");

  return (
    <div className="flex flex-col items-center gap-4">
      <fieldset className="inline-flex rounded-lg border border-border bg-surface-2 p-1">
        <legend className="sr-only">Drawer edge</legend>
        {SIDES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={side === option}
            onClick={() => setSide(option)}
            className={
              side === option
                ? "rounded-md bg-card px-2.5 py-1 text-xs font-medium capitalize text-foreground shadow-xs"
                : "rounded-md px-2.5 py-1 text-xs font-medium capitalize text-muted-foreground transition-colors hover:text-foreground"
            }
          >
            {option}
          </button>
        ))}
      </fieldset>

      <Drawer
        side={side}
        snapPoints={side === "bottom" ? [0.45, 0.8] : ["content"]}
        defaultSnapPoint={side === "bottom" ? 0.45 : "content"}
      >
        <DrawerTrigger>Open {side} drawer</DrawerTrigger>
        <DrawerBackdrop />
        <DrawerContent showCloseButton={side === "left" || side === "right"}>
          {side === "bottom" ? <DrawerHandle /> : null}
          <DrawerHeader>
            <DrawerTitle>Motion presets</DrawerTitle>
            <DrawerDescription>
              Drag the sheet toward its edge, press the handle, or press Escape to dismiss.
            </DrawerDescription>
          </DrawerHeader>
          <div className="flex flex-col gap-2 text-sm text-muted-foreground">
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-2 px-3.5 py-2.5">
              <span className="font-medium text-foreground">Popup spring</span>
              <span className="font-mono text-xs">0.30s · 15% bounce</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-2 px-3.5 py-2.5">
              <span className="font-medium text-foreground">Drawer curve</span>
              <span className="font-mono text-xs">0.20s · critically damped</span>
            </div>
          </div>
          <DrawerFooter>
            <DrawerClose>Cancel</DrawerClose>
            <DrawerClose variant="primary" value="apply">
              Apply presets
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
