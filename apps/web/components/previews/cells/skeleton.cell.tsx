"use client";

import { Skeleton, SkeletonBlock, SkeletonCircle, SkeletonLine } from "@/components/ui/skeleton";

export function SkeletonCell() {
  return (
    <Skeleton
      loading
      label="Post"
      className="w-full max-w-60"
      placeholder={
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <SkeletonCircle size={40} />
            <div className="flex min-w-0 flex-1 flex-col">
              <SkeletonLine width="56%" />
              <SkeletonLine width="80%" size="sm" />
            </div>
          </div>
          <SkeletonBlock height={64} />
        </div>
      }
    />
  );
}
