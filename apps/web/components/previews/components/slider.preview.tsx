"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@/components/ui/slider";

export function SliderPreview() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-6">
      <Field>
        <Slider defaultValue={65} variant="fade" sound format={{ style: "unit", unit: "percent" }}>
          <div className="flex items-center justify-between">
            <FieldLabel>Master output</FieldLabel>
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

      <Field>
        <Slider
          defaultValue={[20, 80]}
          step={5}
          sound
          format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
        >
          <div className="flex items-center justify-between">
            <FieldLabel>Budget range</FieldLabel>
            <SliderValue />
          </div>
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              <SliderThumb index={0} aria-label="Minimum budget" />
              <SliderThumb index={1} aria-label="Maximum budget" />
            </SliderTrack>
          </SliderControl>
        </Slider>
      </Field>
    </div>
  );
}
