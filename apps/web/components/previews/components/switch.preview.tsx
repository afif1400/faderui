"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";

export function SwitchPreview() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-2.5">
      <Field layout="card">
        <div className="space-y-0.5">
          <FieldLabel>Spring transitions</FieldLabel>
          <FieldDescription>Smooth velocity-preserving motion.</FieldDescription>
        </div>
        <Switch defaultChecked sound />
      </Field>
      <Field layout="card">
        <div className="space-y-0.5">
          <FieldLabel>Haptic audio</FieldLabel>
          <FieldDescription>Play a subtle latch snap on toggle.</FieldDescription>
        </div>
        <Switch sound />
      </Field>
    </div>
  );
}
