"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import {
  type ListData,
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const EASINGS: ListData = [
  { value: "spring-press", label: "Spring press" },
  { value: "spring-layout", label: "Spring layout" },
  { value: "popup-spring", label: "Popup spring" },
  { type: "separator" },
  {
    type: "group",
    label: "Curves",
    items: [
      { value: "ease-out", label: "Ease out" },
      { value: "ease-drawer", label: "Ease drawer" },
    ],
  },
];

export function SelectPreview() {
  return (
    <div className="w-full max-w-xs">
      <Field name="easing">
        <FieldLabel>Motion preset</FieldLabel>
        <Select items={EASINGS} defaultValue="popup-spring" sound placeholder="Choose a preset">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="spring-press">Spring press</SelectItem>
            <SelectItem value="spring-layout">Spring layout</SelectItem>
            <SelectItem value="popup-spring">Popup spring</SelectItem>
            <SelectSeparator />
            <SelectGroup>
              <SelectGroupLabel>Curves</SelectGroupLabel>
              <SelectItem value="ease-out">Ease out</SelectItem>
              <SelectItem value="ease-drawer">Ease drawer</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}
