"use client";

import { FolderOpen } from "lucide-react";
import { EmptyState, EmptyStateDescription, EmptyStateMedia, EmptyStateTitle } from "@/components/ui/empty-state";

export function EmptyStateCell() {
  return (
    <EmptyState className="p-0">
      <EmptyStateMedia>
        <FolderOpen />
      </EmptyStateMedia>
      <EmptyStateTitle>No projects yet</EmptyStateTitle>
      <EmptyStateDescription>Your first one shows up here.</EmptyStateDescription>
    </EmptyState>
  );
}
