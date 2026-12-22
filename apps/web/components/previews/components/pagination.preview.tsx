"use client";

import { useState } from "react";
import {
  Pagination,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export function PaginationPreview() {
  const [page, setPage] = useState(4);
  const pageCount = 12;

  return (
    <div className="flex flex-col items-center gap-3">
      <Pagination pageCount={pageCount} page={page} onPageChange={setPage} sound>
        <PaginationList>
          {({ items }) => (
            <>
              <PaginationItem className="max-sm:hidden">
                <PaginationFirst />
              </PaginationItem>
              <PaginationItem>
                <PaginationPrevious iconOnly />
              </PaginationItem>
              {items.map((item) => (
                <PaginationItem key={item}>
                  {typeof item === "number" ? (
                    <PaginationLink page={item} />
                  ) : (
                    <PaginationEllipsis />
                  )}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext iconOnly />
              </PaginationItem>
              <PaginationItem className="max-sm:hidden">
                <PaginationLast />
              </PaginationItem>
            </>
          )}
        </PaginationList>
      </Pagination>

      <span className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
        Page {page} of {pageCount}
      </span>
    </div>
  );
}
