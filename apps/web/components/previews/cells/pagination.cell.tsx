"use client";

import { useState } from "react";
import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export function PaginationCell() {
  const [page, setPage] = useState(2);
  return (
    <Pagination pageCount={4} page={page} onPageChange={setPage} sound>
      <PaginationList>
        {({ items }) => (
          <>
            <PaginationItem>
              <PaginationPrevious iconOnly />
            </PaginationItem>
            {items.map((item) => (
              <PaginationItem key={item}>{typeof item === "number" ? <PaginationLink page={item} /> : <PaginationEllipsis />}</PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext iconOnly />
            </PaginationItem>
          </>
        )}
      </PaginationList>
    </Pagination>
  );
}
