"use client";

import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@/components/ui/number-input";

export function NumberInputCell() {
  return (
    <NumberInput defaultValue={4} min={1} max={24} sound aria-label="Seats" className="w-full max-w-40">
      <NumberInputGroup>
        <NumberInputDecrement />
        <NumberInputControl aria-label="Seats" />
        <NumberInputIncrement />
      </NumberInputGroup>
    </NumberInput>
  );
}
