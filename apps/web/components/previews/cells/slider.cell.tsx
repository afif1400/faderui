"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from "@/components/ui/slider";

export function SliderCell() {
  return (
    <Field className="w-full max-w-60">
      <Slider defaultValue={65} sound format={{ style: "unit", unit: "percent" }}>
        <div className="flex items-center justify-between">
          <FieldLabel>Volume</FieldLabel>
          <SliderValue />
        </div>
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
      </Slider>
    </Field>
  );
}
