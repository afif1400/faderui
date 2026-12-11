"use client";

import { LikeButton } from "@/components/micro/like-button";

export function LikeButtonPreview() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <LikeButton count={42} sound />
      <LikeButton count={128} defaultLiked sound />
    </div>
  );
}
