"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Radio, RadioGroup } from "@/components/ui/radio";

const CURVES = [
  { value: "press", label: "Press spring", hint: "Snappy 400/26 response for controls." },
  { value: "layout", label: "Layout glide", hint: "Weighted indicator motion across tabs." },
  { value: "ease", label: "Ease out", hint: "Decelerating curve without bounce." },
] as const;

export function RadioPreview() {
  return (
    <div className="w-full max-w-xs">
      <Field>
        <FieldLabel>Motion profile</FieldLabel>
        <RadioGroup defaultValue="press" sound>
          {CURVES.map((curve) => (
            <Label
              key={curve.value}
              className="flex w-full cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-3 font-normal transition-colors hover:border-border-strong has-[[data-checked]]:border-fader-accent/70 has-[[data-checked]]:bg-surface-2/50"
            >
              <Radio value={curve.value} className="mt-0.5" />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium leading-tight text-foreground">
                  {curve.label}
                </span>
                <span className="text-xs leading-relaxed text-muted-foreground">{curve.hint}</span>
              </span>
            </Label>
          ))}
        </RadioGroup>
      </Field>
    </div>
  );
}
