"use client";

import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
} from "@/components/ui/color-picker";

export function ColorPickerCell() {
  return (
    <ColorPicker aria-label="Color" defaultValue="#2a66c8" sound className="w-full max-w-60">
      <ColorPickerArea className="h-24">
        <ColorPickerAreaThumb />
      </ColorPickerArea>
      <ColorPickerSlider channel="hue">
        <ColorPickerSliderThumb />
      </ColorPickerSlider>
      <ColorPickerSwatches>
        {["#1f3dff", "#22c55e", "#eab308", "#f97316", "#ef4444", "#a855f7"].map((color) => (
          <ColorPickerSwatchItem key={color} value={color} />
        ))}
      </ColorPickerSwatches>
    </ColorPicker>
  );
}
