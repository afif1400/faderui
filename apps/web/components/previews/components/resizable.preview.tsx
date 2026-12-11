"use client";

import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from "@/components/ui/resizable";

export function ResizablePreview() {
  return (
    <div className="h-52 w-full max-w-lg">
      <Resizable step={5} largeStep={15}>
        <ResizablePanel defaultSize={36} minSize={24} className="bg-surface-2/40 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Explorer
          </p>
          <ul className="mt-2.5 flex flex-col gap-1.5 text-xs text-foreground">
            <li>accordion.tsx</li>
            <li>resizable.tsx</li>
            <li>scroll-area.tsx</li>
          </ul>
        </ResizablePanel>
        <ResizableHandle withHandle aria-label="Resize explorer pane" />
        <ResizablePanel defaultSize={64} minSize={35}>
          <Resizable orientation="vertical" step={5}>
            <ResizablePanel defaultSize={62} minSize={30} className="p-4">
              <p className="text-sm font-medium text-foreground">Editor</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Drag either divider or focus it and step with arrow keys.
              </p>
            </ResizablePanel>
            <ResizableHandle aria-label="Resize terminal pane" />
            <ResizablePanel defaultSize={38} minSize={25} className="bg-surface-2/30 p-3.5">
              <p className="text-xs font-medium text-muted-foreground">
                Terminal ready on port 3000
              </p>
            </ResizablePanel>
          </Resizable>
        </ResizablePanel>
      </Resizable>
    </div>
  );
}
