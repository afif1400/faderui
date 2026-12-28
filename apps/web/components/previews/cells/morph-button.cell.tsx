"use client";

import { MorphButton } from "@/components/micro/morph-button";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function MorphButtonCell() {
  return <MorphButton sound onAction={() => wait(1100)} />;
}
