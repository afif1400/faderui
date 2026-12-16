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

  test("takes className as a function of its state on every part", () => {
    render(
      <Slider defaultValue={5} className={() => "fn-root"}>
        <SliderValue className={() => "fn-value"} />
        <SliderControl className={() => "fn-control"}>
          <SliderTrack className={() => "fn-track"}>
            <SliderIndicator className={() => "fn-indicator"} />
            <SliderThumb aria-label="Volume" className={() => "fn-thumb"} />
          </SliderTrack>
        </SliderControl>
      </Slider>,
    );

    for (const part of ["root", "value", "control", "track", "indicator", "thumb"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });

  test("names the thumbs it renders, and lets a label on the page win", async () => {
    const { container, getByRole } = render(
      <div>
        <Slider defaultValue={5} />
        <Slider defaultValue={5} labels={{ thumb: "Wert" }} />
        <Slider defaultValue={[2, 8]} labels={{ rangeThumb: "Griff {index}" }} />
        <Field>
          <FieldLabel>Volume</FieldLabel>
          <Slider defaultValue={5} labels={{ thumb: "Not this" }} />
        </Field>
        {/* biome-ignore lint/a11y/noLabelWithoutControl: Slider renders the input this label wraps. */}
        <label>
          Balance
          <Slider defaultValue={5} />
        </label>
      </div>,
    );

    for (const name of ["Value", "Wert", "Griff 1", "Griff 2", "Volume", "Balance"]) {
      expect(getByRole("slider", { name })).toBeTruthy();
    }
    expect((await axe(container)).violations).toEqual([]);
  });
});
