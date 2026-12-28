"use client";

import { BookmarkButton } from "@/components/micro/bookmark-button";

export function BookmarkButtonCell() {
  return (
    <div className="flex items-center gap-3">
      <BookmarkButton sound />
      <BookmarkButton defaultBookmarked sound>
        Saved
      </BookmarkButton>
    </div>
  );
}
