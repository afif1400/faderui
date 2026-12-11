import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@/components/ui/slider";
import { inTabOrder, isDisabled, valueNow } from "./slider-value";

afterEach(cleanup);

describe("Slider", () => {
  test("passes axe, steps with keyboard on single and range sliders, and supports UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Field>
          <Slider defaultValue={50} step={5}>
            <FieldLabel>Volume</FieldLabel>
            <SliderValue />
            <SliderControl>
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb />
              </SliderTrack>
            </SliderControl>
          </Slider>
        </Field>

        <Field>
          <Slider defaultValue={[20, 80]} step={10}>
            <FieldLabel>Price range</FieldLabel>
            <SliderValue />
            <SliderControl>
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb index={0} aria-label="Minimum price" />
                <SliderThumb index={1} aria-label="Maximum price" />
              </SliderTrack>
            </SliderControl>
          </Slider>
        </Field>

        <Field>
          <Slider defaultValue={30} disabled>
            <FieldLabel>Locked brightness</FieldLabel>
            <SliderControl>
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb />
              </SliderTrack>
            </SliderControl>
          </Slider>
        </Field>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const volume = getByRole("slider", { name: "Volume" });
    expect(valueNow(volume)).toBe(50);
    expect(inTabOrder(volume)).toBe(true);

    act(() => {
      volume.focus();
    });
    expect(document.activeElement).toBe(volume);
    fireEvent.keyDown(volume, { key: "ArrowRight" });
    expect(valueNow(volume)).toBe(55);
    fireEvent.keyDown(volume, { key: "End" });
    expect(valueNow(volume)).toBe(100);

    const minPrice = getByRole("slider", { name: "Minimum price" });
    const maxPrice = getByRole("slider", { name: "Maximum price" });
    expect(valueNow(minPrice)).toBe(20);
    expect(valueNow(maxPrice)).toBe(80);

    const locked = getByRole("slider", { name: "Locked brightness" });
    expect(isDisabled(locked)).toBe(true);

    const snap = agent.snapshot();
    const volumeEntry = snap.find(
      (item) => item.component === "slider" && item.label === "Volume",
    );
    if (!volumeEntry) throw new Error("Expected Volume slider in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: volumeEntry.ref, action: "setValue", args: [25] }] }),
    );
    expect(res.ok).toBe(true);
    expect(valueNow(volume)).toBe(25);

    const rangeEntry = snap.find(
      (item) => item.component === "slider" && item.label === "Price range",
    );
    if (!rangeEntry) throw new Error("Expected Price range slider in agent snapshot");

    const rangeRes = await act(() =>
      agent.act({ steps: [{ ref: rangeEntry.ref, action: "setValue", args: [[30, 70]] }] }),
    );
    expect(rangeRes.ok).toBe(true);
    expect(valueNow(minPrice)).toBe(30);
    expect(valueNow(maxPrice)).toBe(70);

    const lockedEntry = snap.find(
      (item) => item.component === "slider" && item.label === "Locked brightness",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked brightness", action: "setValue", args: [80] }],
      }),
    );
    expect(refused.ok).toBe(false);
    expect(valueNow(locked)).toBe(30);
  });
});
