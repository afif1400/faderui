"use client";

import { LikeButton } from "@/components/micro/like-button";

export function LikeButtonCell() {
  return (
    <div className="flex items-center gap-3">
      <LikeButton count={42} sound />
      <LikeButton count={128} defaultLiked sound />
    </div>
  );
}
