import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { SpeedControl, SpeedQuickToggle } from "@/components/app/chrome/speed-control";
import { getSiteSpeed, setSiteSpeed } from "@/lib/site-speed";
import { withIntl } from "./intl";
import { valueNow } from "./slider-value";

afterEach(() => {
  cleanup();
  setSiteSpeed(1);
});

/** Runs a case with the system's reduced motion setting answered as given. */
function withReducedMotion(reduced: boolean, run: () => Promise<void> | void) {
  const original = window.matchMedia;
  window.matchMedia = (query: string) =>
    query.includes("prefers-reduced-motion")
      ? ({ matches: reduced, media: query, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList)
      : original(query);
  return Promise.resolve()
    .then(run)
    .finally(() => {
      window.matchMedia = original;
    });
}

const SLIDER = { name: "Speed of the demos on this page" };

test("the speed popover exposes presets, a 0.1-step slider, and writes the site speed", () =>
  withReducedMotion(false, async () => {
    const { container, getByRole } = render(withIntl(<SpeedControl />));
    const chip = getByRole("button", { name: "Speed of the demos on this page, 1.0×" });
    act(() => chip.click());

    const slider = getByRole("slider", SLIDER);
    expect(getByRole("group", { name: "Speed presets" })).toBeTruthy();
    expect(valueNow(slider)).toBe(1);
    expect(slider.getAttribute("aria-valuetext")).toBe("1.0×");

    // 1-click preset sets site speed immediately.
    const slowPreset = getByRole("button", { name: "0.2×" });
    act(() => slowPreset.click());
    expect(getSiteSpeed()).toBeCloseTo(0.2);

    // Reset puts it back to 1×.
    const resetToOne = getByRole("button", { name: "0.2×, reset to 1×" });
    act(() => resetToOne.click());
    expect(getSiteSpeed()).toBe(1);

    act(() => {
      slider.focus();
      fireEvent.keyDown(slider, { key: "ArrowRight" });
    });
    expect(getSiteSpeed()).toBeCloseTo(1.1);
    act(() => {
      fireEvent.keyDown(slider, { key: "ArrowLeft" });
    });
    act(() => {
      fireEvent.keyDown(slider, { key: "ArrowLeft" });
    });
    expect(getSiteSpeed()).toBeCloseTo(0.9);
    act(() => {
      fireEvent.keyDown(slider, { key: "Home" });
    });
    expect(getSiteSpeed()).toBeCloseTo(0.1);
    act(() => {
      fireEvent.keyDown(slider, { key: "End" });
    });
    expect(getSiteSpeed()).toBe(2);

    const reset = getByRole("button", { name: "2.0×, reset to 1×" });
    act(() => reset.click());
    expect(getSiteSpeed()).toBe(1);

    expect((await axe(container)).violations).toEqual([]);
  }));

test("the speed chip and slider follow the store when something else sets it", () =>
  withReducedMotion(false, () => {
    const { getByRole } = render(withIntl(<SpeedControl />));
    const chip = getByRole("button", { name: "Speed of the demos on this page, 1.0×" });
    act(() => chip.click());
    act(() => setSiteSpeed(0.5));
    expect(valueNow(getByRole("slider", SLIDER))).toBe(0.5);
    expect(getByRole("button", { name: "Speed of the demos on this page, 0.5×" })).toBeTruthy();
  }));

test("SpeedQuickToggle toggles between 0.2× slow-mo and 1.0× normal speed", () =>
  withReducedMotion(false, () => {
    const { getByRole } = render(withIntl(<SpeedQuickToggle />));
    const toggle = getByRole("button", { name: "Slow down demos to 0.2×" });
    act(() => toggle.click());
    expect(getSiteSpeed()).toBeCloseTo(0.2);
    const reset = getByRole("button", { name: "Return demos to normal speed (1.0×)" });
    act(() => reset.click());
    expect(getSiteSpeed()).toBe(1);
  }));

test("the speed control is gone when the system asks for reduced motion", () =>
  withReducedMotion(true, () => {
    const { container } = render(withIntl(<SpeedControl />));
    expect(container.innerHTML).toBe("");
  }));
