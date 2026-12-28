"use client";

import { Rating } from "@/components/ui/rating";

export function RatingCell() {
  return <Rating defaultValue={4} size="lg" step={0.5} deselectable sound aria-label="Rating" />;
}
