"use client";

import { BookmarkButton } from "@/components/micro/bookmark-button";

export function BookmarkButtonPreview() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <BookmarkButton sound />
      <BookmarkButton defaultBookmarked sound>
        Saved
      </BookmarkButton>
      <BookmarkButton variant="ghost" sound>
        Read later
      </BookmarkButton>
    </div>
  );
}
