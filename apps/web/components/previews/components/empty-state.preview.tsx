"use client";

import { Download, FolderOpen, Plus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "@/components/ui/empty-state";

const IMPORTED = ["Atlas", "Beacon", "Harbor"];

export function EmptyStatePreview() {
  const [projects, setProjects] = useState<string[]>([]);

  return (
    <div className="relative flex h-84 w-full max-w-md items-center justify-center overflow-hidden rounded-xl border border-border bg-card">
      <AnimatePresence mode="wait" initial={false}>
        {projects.length === 0 ? (
          <motion.div key="empty" exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.14 }} className="w-full">
            <EmptyState>
              <EmptyStateMedia>
                <FolderOpen />
              </EmptyStateMedia>
              <EmptyStateTitle>No projects yet</EmptyStateTitle>
              <EmptyStateDescription>
                Start a new one, or bring in the projects you already have.
              </EmptyStateDescription>
              <EmptyStateActions>
                <Button onClick={() => setProjects(["Untitled project"])}>
                  <Plus aria-hidden="true" className="size-4" />
                  New project
                </Button>
                <Button
                  variant="outline"
                  onClick={async () => {
                    await new Promise((resolve) => setTimeout(resolve, 900));
                    setProjects(IMPORTED);
                  }}
                >
                  <Download aria-hidden="true" className="size-4" />
                  Import
                </Button>
              </EmptyStateActions>
            </EmptyState>
          </motion.div>
        ) : (
          <motion.ul
            key="list"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="h-full w-full p-2"
          >
            <AnimatePresence initial={false}>
              {projects.map((project) => (
                <motion.li
                  key={project}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.16 }}
                  className="overflow-hidden"
                >
                  <div className="flex h-12 items-center gap-3 rounded-lg pr-1.5 pl-3 text-sm">
                    <FolderOpen aria-hidden="true" className="size-4 text-sky" />
                    <span className="flex-1">{project}</span>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Delete ${project}`}
                      onClick={() => setProjects((current) => current.filter((entry) => entry !== project))}
                    >
                      <X aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
