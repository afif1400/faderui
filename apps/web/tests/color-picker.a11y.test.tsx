import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerContent,
  ColorPickerInput,
  ColorPickerPopover,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
  ColorPickerTrigger,
} from "@/components/ui/color-picker";

afterEach(cleanup);

describe("ColorPicker", () => {
  test("passes axe inline and in popover, supports keyboard stepping, swatches, and UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole, queryByRole } = render(
      <div>
        <ColorPicker aria-label="Brand color" defaultValue="#0ea5e9">
          <ColorPickerArea>
            <ColorPickerAreaThumb />
          </ColorPickerArea>
          <ColorPickerSlider channel="hue">
            <ColorPickerSliderThumb />
          </ColorPickerSlider>
          <ColorPickerSlider channel="alpha">
            <ColorPickerSliderThumb />
          </ColorPickerSlider>
          <ColorPickerSwatch />
          <ColorPickerInput />
          <ColorPickerChannelInput channel="hue" />
          <ColorPickerSwatches>
            <ColorPickerSwatchItem value="#ef4444" />
            <ColorPickerSwatchItem value="#22c55e" />
          </ColorPickerSwatches>
        </ColorPicker>

        <ColorPicker aria-label="Popover color" defaultValue="#22c55e">
          <ColorPickerPopover>
            <ColorPickerTrigger />
            <ColorPickerContent>
              <ColorPickerArea>
                <ColorPickerAreaThumb />
              </ColorPickerArea>
              <ColorPickerSlider channel="hue">
                <ColorPickerSliderThumb />
              </ColorPickerSlider>
              <ColorPickerInput />
            </ColorPickerContent>
          </ColorPickerPopover>
        </ColorPicker>

        <ColorPicker aria-label="Locked color" defaultValue="#6366f1" disabled>
          <ColorPickerArea>
            <ColorPickerAreaThumb />
          </ColorPickerArea>
          <ColorPickerInput />
        </ColorPicker>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const brandGroup = getByRole("group", { name: "Brand color" });
    const hueSlider = within(brandGroup).getByRole("slider", { name: "Hue" });
    const beforeHue = Number(hueSlider.getAttribute("aria-valuenow"));
    act(() => {
      hueSlider.focus();
    });
    fireEvent.keyDown(hueSlider, { key: "ArrowRight" });
    const afterHue = Number(hueSlider.getAttribute("aria-valuenow"));
    expect(afterHue).not.toBe(beforeHue);

    const swatchOptions = within(brandGroup).getAllByRole("option");
    fireEvent.click(swatchOptions[0] as HTMLElement);
    const hexInput = within(brandGroup).getByRole("textbox", {
      name: "Color value",
    }) as HTMLInputElement;
    expect(hexInput.value.toLowerCase()).toBe("#ef4444");

    expect(queryByRole("dialog")).toBeNull();
    const triggerBtn = getByRole("button", { name: "Choose color" });
    fireEvent.click(triggerBtn);
    const popoverDialog = getByRole("dialog");
    expect(popoverDialog).toBeTruthy();
    expect((await axe(document.body, { rules: { region: { enabled: false } } })).violations).toEqual([]);
    fireEvent.keyDown(popoverDialog, { key: "Escape" });
    expect(queryByRole("dialog")).toBeNull();

    const snap = agent.snapshot();
    const brandEntry = snap.find(
      (item) => item.component === "color-picker" && item.label === "Brand color",
    );
    if (!brandEntry) throw new Error("Expected Brand color color-picker in agent snapshot");

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: brandEntry.ref, action: "setValue", args: ["#22c55e"] }] }),
    );
    expect(setRes.ok).toBe(true);
    expect(hexInput.value.toLowerCase()).toBe("#22c55e");

    const lockedEntry = snap.find(
      (item) => item.component === "color-picker" && item.label === "Locked color",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked color", action: "setValue", args: ["#000000"] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });
});
