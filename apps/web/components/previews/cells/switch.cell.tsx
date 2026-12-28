"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";

export function SwitchCell() {
  return (
    <div className="flex w-full max-w-44 flex-col gap-4">
      <Field layout="horizontal">
        <FieldLabel>Wi-Fi</FieldLabel>
        <Switch defaultChecked sound />
      </Field>
      <Field layout="horizontal">
        <FieldLabel>Bluetooth</FieldLabel>
        <Switch sound />
      </Field>
    </div>
  );
}
