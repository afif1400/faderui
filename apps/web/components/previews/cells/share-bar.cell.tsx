"use client";

import { ShareBar } from "@/components/micro/share-bar";

export function ShareBarCell() {
  return <ShareBar defaultOpen url="https://example.com/posts/motion" title="Motion" sound />;
}
