"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function AlertDialogPreview() {
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-center gap-3">
      <AlertDialog
        onOpenChange={(open, details) => {
          if (!open) {
            setStatus(
              details.returnValue === "confirm"
                ? "Workspace scheduled for deletion."
                : "Deletion canceled.",
            );
          }
        }}
      >
        <AlertDialogTrigger variant="destructive">Delete workspace</AlertDialogTrigger>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this workspace?</AlertDialogTitle>
            <AlertDialogDescription>
              All projects, tokens, and deployment history will be permanently removed for every
              member. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>Cancel</AlertDialogClose>
            <AlertDialogClose variant="destructive" value="confirm">
              Delete workspace
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {status ? <p className="text-xs text-muted-foreground">{status}</p> : null}
    </div>
  );
}
