"use client";

import { useState } from "react";
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerContent,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerPopover,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
  ColorPickerTrigger,
} from "@/components/ui/color-picker";
import { Field, FieldLabel } from "@/components/ui/field";

const PRESETS = [
  "#1f3dff",
  "#2a66c8",
  "#0f7a5c",
  "#22c55e",
  "#eab308",
  "#f97316",
  "#ef4444",
  "#a855f7",
];

export function ColorPickerPreview() {
  const [accent, setAccent] = useState("#1f3dff");

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-6">
      <div className="flex items-center gap-3">
        <Field name="themeAccent">
          <FieldLabel>Accent popover</FieldLabel>
          <ColorPicker value={accent} onValueChange={setAccent} sound>
            <ColorPickerPopover>
              <ColorPickerTrigger>
                <ColorPickerSwatch className="size-4.5 rounded-full" />
                <span className="font-mono text-xs tabular-nums">{accent}</span>
              </ColorPickerTrigger>
              <ColorPickerContent>
                <ColorPickerArea>
                  <ColorPickerAreaThumb />
                </ColorPickerArea>
                <div className="flex flex-col gap-2">
                  <ColorPickerSlider channel="hue">
                    <ColorPickerSliderThumb />
                  </ColorPickerSlider>
                  <ColorPickerSlider channel="alpha">
                    <ColorPickerSliderThumb />
                  </ColorPickerSlider>
                </div>
                <div className="flex items-center gap-1.5">
                  <ColorPickerInput className="flex-1" />
                  <ColorPickerChannelInput channel="alpha" />
                  <ColorPickerEyeDropper />
                </div>
                <ColorPickerSwatches>
                  {PRESETS.map((preset) => (
                    <ColorPickerSwatchItem key={preset} value={preset} />
                  ))}
                </ColorPickerSwatches>
              </ColorPickerContent>
            </ColorPickerPopover>
          </ColorPicker>
        </Field>
      </div>

      <div className="w-full max-w-xs rounded-2xl border border-border bg-card p-3.5 shadow-xs">
        <ColorPicker aria-label="Surface color" defaultValue="#2a66c8" sound>
          <ColorPickerArea>
            <ColorPickerAreaThumb />
          </ColorPickerArea>
          <div className="flex flex-col gap-2">
            <ColorPickerSlider channel="hue">
              <ColorPickerSliderThumb />
            </ColorPickerSlider>
            <ColorPickerSlider channel="alpha">
              <ColorPickerSliderThumb />
            </ColorPickerSlider>
          </div>
          <div className="flex items-center gap-1.5">
            <ColorPickerSwatch />
            <ColorPickerInput className="flex-1" />
            <ColorPickerChannelInput channel="hue" />
          </div>
          <ColorPickerSwatches>
            {PRESETS.map((preset) => (
              <ColorPickerSwatchItem key={preset} value={preset} />
            ))}
          </ColorPickerSwatches>
        </ColorPicker>
      </div>
    </div>
  );
}
