"use client";

import { DiffReview } from "@/components/ui/diff-review";

const BEFORE = `export async function getSession(id) {
  return load(id);
}
`;

const AFTER = `export async function getSession(id) {
  const hit = cache.get(id);
  return hit ?? load(id);
}
`;

export function DiffReviewCell() {
  return <DiffReview className="[&>div:first-child]:hidden" files={[{ path: "store.ts", before: BEFORE, after: AFTER }]} />;
}
