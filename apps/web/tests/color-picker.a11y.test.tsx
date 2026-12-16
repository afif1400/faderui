import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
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
  createPopoverController,
} from "@/components/ui/color-picker";
import { Field, FieldLabel } from "@/components/ui/field";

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

  test("passes a function className to every part", () => {
    render(
      <ColorPicker aria-label="Brand" defaultValue="#0ea5e9" className={() => "fn-root"}>
        <ColorPickerArea className={() => "fn-area"}>
          <ColorPickerAreaCanvas className={() => "fn-canvas"} />
          <ColorPickerAreaThumb className={() => "fn-area-thumb"} />
        </ColorPickerArea>
        <ColorPickerSlider className={() => "fn-slider"}>
          <ColorPickerSliderThumb className={() => "fn-slider-thumb"} />
        </ColorPickerSlider>
        <ColorPickerSwatch className={() => "fn-swatch"} />
        <ColorPickerInput className={() => "fn-input"} />
        <ColorPickerChannelInput className={() => "fn-channel"} />
        <ColorPickerSwatches className={() => "fn-swatches"}>
          <ColorPickerSwatchItem value="#ef4444" className={() => "fn-swatch-item"} />
        </ColorPickerSwatches>
        <ColorPickerEyeDropper className={() => "fn-eye-dropper"} />
      </ColorPicker>,
    );

    const parts = [
      "root", "area", "canvas", "area-thumb", "slider", "slider-thumb", "swatch", "input",
      "channel", "swatches", "swatch-item", "eye-dropper",
    ];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("passes a function className to the popover parts", () => {
    render(
      <ColorPicker aria-label="Brand" defaultValue="#0ea5e9">
        <ColorPickerPopover defaultOpen>
          <ColorPickerTrigger className={() => "fn-trigger"} />
          <ColorPickerContent className={() => "fn-content"}>
            <ColorPickerInput />
          </ColorPickerContent>
        </ColorPickerPopover>
      </ColorPicker>,
    );

    // Each keeps its own classes next to the app's.
    expect(document.querySelector(".fn-trigger")?.className).toContain("rounded");
    expect(document.querySelector(".fn-content")?.className).toContain("w-72");
  });

  test("passes a function style to the parts that set their own styles", () => {
    const { container } = render(
      <ColorPicker aria-label="Brand" defaultValue="#0ea5e9">
        <ColorPickerArea style={() => ({ outlineWidth: "7px" })}>
          <ColorPickerAreaThumb style={() => ({ outlineWidth: "7px" })} />
        </ColorPickerArea>
        <ColorPickerSlider style={(state) => ({ outlineWidth: state.channel === "hue" ? "7px" : "0px" })}>
          <ColorPickerSliderThumb style={() => ({ outlineWidth: "7px" })} />
        </ColorPickerSlider>
        <ColorPickerSwatch style={() => ({ outlineWidth: "7px" })} />
        <ColorPickerSwatches>
          <ColorPickerSwatchItem value="#ef4444" style={() => ({ outlineWidth: "7px" })} />
        </ColorPickerSwatches>
      </ColorPicker>,
    );

    for (const slot of ["area", "area-thumb", "slider", "slider-thumb", "swatch", "swatch-item"]) {
      const part = container.querySelector<HTMLElement>(`[data-slot="color-picker-${slot}"]`);
      expect([slot, part?.style.outlineWidth]).toEqual([slot, "7px"]);
    }
    // The part's own styles stay.
    expect(
      container.querySelector<HTMLElement>('[data-slot="color-picker-area-thumb"]')?.style.backgroundColor,
    ).toBe("var(--color-picker-color)");
  });

  test("names the default channel input after the space's own channel", () => {
    const { getByRole } = render(
      <div>
        <ColorPicker aria-label="RGB" space="srgb" defaultValue="#0ea5e9">
          <ColorPickerChannelInput />
        </ColorPicker>
        <ColorPicker aria-label="HSV" defaultValue="#0ea5e9">
          <ColorPickerChannelInput />
        </ColorPicker>
      </div>,
    );

    const blue = getByRole("group", { name: "RGB" }).querySelector("input[data-channel]");
    expect(blue?.getAttribute("aria-label")).toBe("Blue");
    expect((blue as HTMLInputElement).value).toBe("233");
    const hue = getByRole("group", { name: "HSV" }).querySelector("input[data-channel]");
    expect(hue?.getAttribute("aria-label")).toBe("Hue");
  });

  test("disables the trigger with the picker or its field", () => {
    const picker = (
      <ColorPickerPopover>
        <ColorPickerTrigger />
        <ColorPickerContent>
          <ColorPickerInput />
        </ColorPickerContent>
      </ColorPickerPopover>
    );
    const { getAllByRole, queryByRole } = render(
      <div>
        <ColorPicker aria-label="Locked" defaultValue="#0ea5e9" disabled>
          {picker}
        </ColorPicker>
        <Field disabled>
          <FieldLabel>Brand</FieldLabel>
          <ColorPicker defaultValue="#0ea5e9">{picker}</ColorPicker>
        </Field>
        <ColorPicker aria-label="Open" defaultValue="#0ea5e9">
          {picker}
        </ColorPicker>
      </div>,
    );

    const triggers = getAllByRole("button", { name: "Choose color" }) as HTMLButtonElement[];
    expect(triggers.map((trigger) => trigger.disabled)).toEqual([true, true, false]);
    fireEvent.click(triggers[0] as HTMLButtonElement);
    fireEvent.click(triggers[1] as HTMLButtonElement);
    expect(queryByRole("dialog")).toBeNull();
    fireEvent.click(triggers[2] as HTMLButtonElement);
    expect(queryByRole("dialog")).toBeTruthy();
  });

  test("names the thumbs from labels, and follows the channels they edit", () => {
    const parts = (
      <>
        <ColorPickerArea>
          <ColorPickerAreaThumb />
        </ColorPickerArea>
        <ColorPickerSlider>
          <ColorPickerSliderThumb />
        </ColorPickerSlider>
      </>
    );
    const { getByRole } = render(
      <div>
        <ColorPicker aria-label="Default" defaultValue="#0ea5e9">
          {parts}
        </ColorPicker>
        <ColorPicker aria-label="RGB" space="srgb" defaultValue="#0ea5e9">
          {parts}
        </ColorPicker>
        <ColorPicker
          aria-label="German"
          defaultValue="#0ea5e9"
          labels={{
            hue: "Farbton",
            saturation: "S\u00e4ttigung",
            brightness: "Helligkeit",
            alpha: "Deckkraft",
            areaThumb: "{x} und {y}",
          }}
        >
          {parts}
          <ColorPickerArea x="hue" y="brightness">
            <ColorPickerAreaThumb />
          </ColorPickerArea>
          <ColorPickerSlider channel="alpha">
            <ColorPickerSliderThumb />
          </ColorPickerSlider>
          <ColorPickerSlider>
            <ColorPickerSliderThumb aria-label="Own name" />
          </ColorPickerSlider>
        </ColorPicker>
      </div>,
    );
    const names = (picker: string) =>
      within(getByRole("group", { name: picker }))
        .getAllByRole("slider")
        .map((thumb) => thumb.getAttribute("aria-label"));

    expect(names("Default")).toEqual(["Saturation and brightness", "Hue"]);
    expect(names("RGB")).toEqual(["Red and green", "Blue"]);
    expect(names("German")).toEqual([
      "S\u00e4ttigung und Helligkeit",
      "Farbton",
      "Farbton und Helligkeit",
      "Deckkraft",
      "Own name",
    ]);
    // The name matches the channels the thumb really edits.
    const second = within(getByRole("group", { name: "German" })).getAllByRole("slider")[2];
    expect(second?.getAttribute("aria-valuetext")).toContain("Hue");
  });

  test("opens the popover from a controller made with its own export", () => {
    const controller = createPopoverController();
    const { queryByRole } = render(
      <ColorPicker aria-label="Brand" defaultValue="#0ea5e9">
        <ColorPickerPopover controller={controller}>
          <ColorPickerTrigger />
          <ColorPickerContent>
            <ColorPickerInput />
          </ColorPickerContent>
        </ColorPickerPopover>
      </ColorPicker>,
    );
    expect(queryByRole("dialog")).toBeNull();
    act(() => {
      controller.open();
    });
    expect(queryByRole("dialog")).toBeTruthy();
  });
});
