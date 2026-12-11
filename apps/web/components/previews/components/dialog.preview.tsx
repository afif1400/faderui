"use client";

import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function DialogPreview() {
  return (
    <Dialog>
      <DialogTrigger>Share prototype</DialogTrigger>
      <DialogBackdrop />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share prototype</DialogTitle>
          <DialogDescription>
            Anyone with this link can inspect the live component and slow down its motion.
          </DialogDescription>
        </DialogHeader>
        <Field name="share-link">
          <FieldLabel>Preview link</FieldLabel>
          <Input readOnly defaultValue="https://example.com/prototypes/motion-demo" />
        </Field>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <DialogClose variant="primary" value="done">
            Done
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
