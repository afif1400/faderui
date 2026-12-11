"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverFooter,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";

export function PopoverPreview() {
  return (
    <Popover>
      <PopoverTrigger>Share link</PopoverTrigger>
      <PopoverContent side="bottom" align="center" sideOffset={10}>
        <PopoverArrow />
        <PopoverHeader>
          <PopoverTitle>Share prototype</PopoverTitle>
          <PopoverDescription>
            Anyone with this link can inspect the live interaction.
          </PopoverDescription>
        </PopoverHeader>
        <Field name="share-url">
          <FieldLabel>URL</FieldLabel>
          <Input readOnly defaultValue="https://example.com/prototypes/spring-sheet" />
        </Field>
        <PopoverFooter>
          <PopoverClose>Cancel</PopoverClose>
          <PopoverClose variant="primary">Done</PopoverClose>
        </PopoverFooter>
      </PopoverContent>
    </Popover>
  );
}
