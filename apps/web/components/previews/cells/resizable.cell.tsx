"use client";

import { Resizable, ResizableHandle, ResizablePanel } from "@/components/ui/resizable";

export function ResizableCell() {
  return (
    <div className="h-36 w-full">
      <Resizable step={5} largeStep={15}>
        <ResizablePanel defaultSize={38} minSize={24} className="grid place-items-center bg-surface-2/40 text-sm text-muted-foreground">
          Files
        </ResizablePanel>
        <ResizableHandle withHandle aria-label="Resize" />
        <ResizablePanel defaultSize={62} minSize={30} className="grid place-items-center text-sm text-muted-foreground">
          Editor
        </ResizablePanel>
      </Resizable>
    </div>
  );
}
