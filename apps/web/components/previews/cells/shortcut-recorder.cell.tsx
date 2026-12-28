"use client";

import { ShortcutRecorder } from "@/components/micro/shortcut-recorder";

export function ShortcutRecorderCell() {
  return <ShortcutRecorder label="Open command palette" defaultValue={["Meta", "K"]} sound className="w-full" />;
}
