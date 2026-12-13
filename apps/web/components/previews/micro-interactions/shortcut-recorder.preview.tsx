"use client";

import { ShortcutRecorder } from "@/components/micro/shortcut-recorder";

export function ShortcutRecorderPreview() {
  return (
    <div className="flex w-full max-w-72 flex-col gap-4">
      <ShortcutRecorder label="Open command palette" defaultValue={["Meta", "K"]} conflicts={["Meta+P", "Control+P"]} sound />
      <ShortcutRecorder label="Toggle sidebar" conflicts={["Meta+K", "Meta+P"]} sound />
    </div>
  );
}
