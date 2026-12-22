import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { type EqBand, EqCurve, eqBiquad, eqResponse } from "@/components/ui/eq-curve";

afterEach(cleanup);

const RATE = 48000;
const at = (band: Omit<EqBand, "id">, frequency: number) => eqResponse([{ ...band }], [frequency], RATE)[0];

describe("EQ Curve response", () => {
  test("matches the cookbook's known coefficients for a Butterworth low pass", () => {
    // 1 kHz at 44.1 kHz with Q 1/√2: the standard second-order Butterworth.
    const [b0, b1, b2, a1, a2] = eqBiquad({ type: "highCut", frequency: 1000, gain: 0, q: Math.SQRT1_2 }, 44100);
    expect(b0).toBeCloseTo(0.0046039984, 6);
    expect(b1).toBeCloseTo(0.0092079968, 6);
    expect(b2).toBeCloseTo(0.0046039984, 6);
    expect(a1).toBeCloseTo(-1.7990948, 5);
    expect(a2).toBeCloseTo(0.8175108, 5);
  });

  test("a bell reaches its gain at its centre and returns to 0 dB far away", () => {
    const bell = { type: "bell" as const, frequency: 1000, gain: 6, q: 1 };
    expect(at(bell, 1000)).toBeCloseTo(6, 6);
    expect(at({ ...bell, gain: -9.5 }, 1000)).toBeCloseTo(-9.5, 6);
    expect(Math.abs(at(bell, 20))).toBeLessThan(0.05);
    expect(Math.abs(at(bell, 20000))).toBeLessThan(0.1);
    // A narrower band falls away faster: an octave up, Q 4 has dropped more than Q 1.
    expect(at({ ...bell, q: 4 }, 2000)).toBeLessThan(at(bell, 2000));
  });

  test("a shelf is at half its gain at its corner and full gain on its own side", () => {
    const low = { type: "lowShelf" as const, frequency: 200, gain: 8, q: 0.71 };
    expect(at(low, 200)).toBeCloseTo(4, 6);
    expect(at(low, 10)).toBeCloseTo(8, 1);
    expect(Math.abs(at(low, 20000))).toBeLessThan(0.05);
    const high = { type: "highShelf" as const, frequency: 6000, gain: -6, q: 0.71 };
    expect(at(high, 6000)).toBeCloseTo(-3, 6);
    expect(at(high, 23900)).toBeCloseTo(-6, 1);
    expect(Math.abs(at(high, 20))).toBeLessThan(0.05);
  });

  test("a cut filter is 20 log10 Q at its corner and passes the other side flat", () => {
    const lowCut = { type: "lowCut" as const, frequency: 80, gain: 0, q: Math.SQRT1_2 };
    expect(at(lowCut, 80)).toBeCloseTo(-3.0103, 3);
    expect(at({ ...lowCut, q: 2 }, 80)).toBeCloseTo(20 * Math.log10(2), 6);
    expect(at(lowCut, 10)).toBeLessThan(-30);
    expect(Math.abs(at(lowCut, 5000))).toBeLessThan(0.01);
    const highCut = { type: "highCut" as const, frequency: 8000, gain: 0, q: Math.SQRT1_2 };
    expect(at(highCut, 8000)).toBeCloseTo(-3.0103, 3);
    // Second order: an octave further on is about 12 dB further down.
    expect(at(highCut, 16000)).toBeLessThan(-11);
    expect(Math.abs(at(highCut, 100))).toBeLessThan(0.01);
  });

  test("bands add in decibels and a bypassed band adds nothing", () => {
    const a = { type: "bell" as const, frequency: 1000, gain: 4, q: 1 };
    const b = { type: "lowShelf" as const, frequency: 300, gain: -3, q: 0.71 };
    const [both] = eqResponse([a, b], [700], RATE);
    expect(both).toBeCloseTo(at(a, 700) + at(b, 700), 9);
    expect(eqResponse([a, { ...b, bypass: true }], [700], RATE)[0]).toBeCloseTo(at(a, 700), 9);
  });
});

const BANDS: EqBand[] = [
  { id: "lo", type: "lowCut", frequency: 40, gain: 0, q: 0.71 },
  { id: "mid", type: "bell", frequency: 1000, gain: 0, q: 1 },
  { id: "top", type: "highShelf", frequency: 8000, gain: 3, q: 0.71, label: "Air" },
];

describe("EqCurve", () => {
  test("passes axe and reads each band in Hz, dB and Q", async () => {
    const { container, getByRole } = render(<EqCurve label="Vocal" defaultValue={BANDS} />);
    expect((await axe(container)).violations).toEqual([]);
    const mid = getByRole("slider", { name: "Band 2" });
    expect(mid.getAttribute("aria-valuenow")).toBe("1000");
    expect(mid.getAttribute("aria-valuemin")).toBe("20");
    expect(mid.getAttribute("aria-valuemax")).toBe("20000");
    expect(mid.getAttribute("aria-valuetext")).toBe("Bell, 1 kHz, 0 dB, Q 1");
    // A cut has no gain to read.
    expect(getByRole("slider", { name: "Band 1" }).getAttribute("aria-valuetext")).toBe("Low cut, 40 Hz, Q 0.71");
    expect(getByRole("slider", { name: "Air" }).getAttribute("aria-valuetext")).toBe("High shelf, 8 kHz, +3 dB, Q 0.71");
  });

  test("keys change frequency, gain and Q, and Delete returns to 0 dB", () => {
    const commits: number[] = [];
    const { getByRole } = render(<EqCurve aria-label="EQ" defaultValue={BANDS} onValueCommit={(bands) => commits.push(bands[1].gain)} />);
    const mid = getByRole("slider", { name: "Band 2" });
    fireEvent.keyDown(mid, { key: "ArrowRight" });
    expect(mid.getAttribute("aria-valuenow")).toBe("1059.5");
    fireEvent.keyDown(mid, { key: "ArrowLeft" });
    expect(mid.getAttribute("aria-valuenow")).toBe("1000");
    fireEvent.keyDown(mid, { key: "ArrowUp" });
    fireEvent.keyDown(mid, { key: "ArrowUp", shiftKey: true });
    fireEvent.keyDown(mid, { key: "PageUp" });
    expect(mid.getAttribute("aria-valuetext")).toBe("Bell, 1 kHz, +3.5 dB, Q 1.25");
    fireEvent.keyDown(mid, { key: "Delete" });
    expect(mid.getAttribute("aria-valuetext")).toBe("Bell, 1 kHz, 0 dB, Q 1.25");
    fireEvent.keyDown(mid, { key: "Home" });
    expect(mid.getAttribute("aria-valuenow")).toBe("20");
    expect(commits).toEqual([0, 0, 0.5, 3.5, 3.5, 0, 0]);

    // Up on a cut changes nothing and commits nothing.
    const lo = getByRole("slider", { name: "Band 1" });
    fireEvent.keyDown(lo, { key: "ArrowUp" });
    expect(lo.getAttribute("aria-valuetext")).toBe("Low cut, 40 Hz, Q 0.71");
    expect(commits).toHaveLength(7);
  });

  test("the wheel changes Q only with the pointer on a focused band", () => {
    const { container, getByRole } = render(<EqCurve aria-label="EQ" defaultValue={BANDS} />);
    const mid = getByRole("slider", { name: "Band 2" });
    fireEvent.wheel(mid, { deltaY: -240 });
    expect(mid.getAttribute("aria-valuetext")).toBe("Bell, 1 kHz, 0 dB, Q 1");
    act(() => mid.focus());
    fireEvent.wheel(mid, { deltaY: -240 });
    expect(mid.getAttribute("aria-valuetext")).toBe("Bell, 1 kHz, 0 dB, Q 2");
    // Elsewhere on the plot, or on another band, the wheel belongs to the page.
    const plot = container.querySelector("[data-slot='eq-curve-plot']") as HTMLElement;
    for (const elsewhere of [plot, getByRole("slider", { name: "Band 1" })]) {
      expect(fireEvent.wheel(elsewhere, { deltaY: 240 })).toBe(true);
    }
    expect(mid.getAttribute("aria-valuetext")).toBe("Bell, 1 kHz, 0 dB, Q 2");
  });

  test("the band buttons reach every band and the type and bypass buttons act on it", async () => {
    // Two bands in the same place: the second covers the first on the plot.
    const stacked: EqBand[] = [
      { id: "a", type: "bell", frequency: 500, gain: 2, q: 1 },
      { id: "b", type: "bell", frequency: 500, gain: 2, q: 1 },
    ];
    const { container, getByRole } = render(<EqCurve label="Stacked" defaultValue={stacked} />);
    const first = getByRole("button", { name: "Band 1: Bell" });
    fireEvent.click(first);
    expect(first.getAttribute("aria-pressed")).toBe("true");
    const band = getByRole("slider", { name: "Band 1" });
    expect(document.activeElement).toBe(band);

    fireEvent.click(getByRole("button", { name: "Low shelf" }));
    expect(band.getAttribute("aria-valuetext")).toBe("Low shelf, 500 Hz, +2 dB, Q 1");
    expect(getByRole("button", { name: "Low shelf" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(getByRole("button", { name: "Low cut" }));
    // A cut has no gain, so its gain is 0 and the spoken value drops it.
    expect(band.getAttribute("aria-valuetext")).toBe("Low cut, 500 Hz, Q 1");

    const bypass = getByRole("button", { name: "Bypass" });
    fireEvent.click(bypass);
    expect(bypass.getAttribute("aria-pressed")).toBe("true");
    expect(band.getAttribute("aria-valuetext")).toBe("Low cut, 500 Hz, Q 1, bypassed");
    expect(getByRole("slider", { name: "Band 2" }).getAttribute("aria-valuetext")).toBe("Bell, 500 Hz, +2 dB, Q 1");
    expect((await axe(container)).violations).toEqual([]);
  });

  test("a change the app cancels leaves the band where it was", () => {
    const seen: number[] = [];
    function Held() {
      const [bands, setBands] = useState(BANDS);
      return (
        <EqCurve
          aria-label="Held"
          value={bands}
          onValueChange={(next, details) => {
            seen.push(next[1].gain);
            // The app caps the boost at +1 dB.
            if (next[1].gain > 1) details.cancel();
            else setBands(next);
          }}
        />
      );
    }
    const { getByRole } = render(<Held />);
    const mid = getByRole("slider", { name: "Band 2" });
    fireEvent.keyDown(mid, { key: "ArrowUp" });
    fireEvent.keyDown(mid, { key: "ArrowUp" });
    fireEvent.keyDown(mid, { key: "ArrowUp" });
    expect(seen).toEqual([0.5, 1, 1.5]);
    expect(mid.getAttribute("aria-valuetext")).toBe("Bell, 1 kHz, +1 dB, Q 1");
  });

  test("disabled blocks keys, buttons and the wheel", () => {
    const { getByRole } = render(<EqCurve aria-label="Locked" defaultValue={BANDS} disabled />);
    const mid = getByRole("slider", { name: "Band 2" });
    expect(mid.getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(mid, { key: "ArrowUp" });
    act(() => mid.focus());
    fireEvent.wheel(mid, { deltaY: -240 });
    fireEvent.click(getByRole("button", { name: "Bypass" }));
    expect(mid.getAttribute("aria-valuetext")).toBe("Bell, 1 kHz, 0 dB, Q 1");
  });

  test("an agent reads every band and sets one by id, label or number", async () => {
    const agent = createAgent();
    const { getByRole } = render(<EqCurve label="Mix bus" defaultValue={BANDS} />);
    const entry = agent.snapshot().find((item) => item.component === "eq-curve");
    expect(entry).toMatchObject({
      component: "eq-curve",
      label: "Mix bus",
      value: [
        { id: "lo", type: "lowCut", frequency: 40, gain: 0, q: 0.71, bypass: false },
        { id: "mid", type: "bell", frequency: 1000, gain: 0, q: 1, bypass: false },
        { id: "top", type: "highShelf", frequency: 8000, gain: 3, q: 0.71, bypass: false, label: "Air" },
      ],
      disabled: false,
      actions: ["setBand"],
    });

    const set = await act(() => agent.act({ steps: [{ ref: "Mix bus", action: "setBand", args: ["mid", { frequency: 2500, gain: -4, q: 2.5 }] }] }));
    expect(set.ok).toBe(true);
    expect(getByRole("slider", { name: "Band 2" }).getAttribute("aria-valuetext")).toBe("Bell, 2.5 kHz, -4 dB, Q 2.5");
    const byLabel = await act(() => agent.act({ steps: [{ ref: "Mix bus", action: "setBand", args: ["Air", { bypass: true }] }] }));
    expect(byLabel.ok).toBe(true);
    expect(getByRole("slider", { name: "Air" }).getAttribute("aria-valuetext")).toBe("High shelf, 8 kHz, +3 dB, Q 0.71, bypassed");
    const byNumber = await act(() => agent.act({ steps: [{ ref: "Mix bus", action: "setBand", args: [1, { type: "highCut", frequency: 12000 }] }] }));
    expect(byNumber.ok).toBe(true);
    expect(getByRole("slider", { name: "Band 1" }).getAttribute("aria-valuetext")).toBe("High cut, 12 kHz, Q 0.71");
  });

  test("an agent is refused bad values, a gain on a cut, a disabled equalizer, and a canceled change", async () => {
    const agent = createAgent();
    function Held() {
      const [bands, setBands] = useState(BANDS);
      return (
        <EqCurve
          label="Held"
          value={bands}
          onValueChange={(next, details) => {
            if (next[1].frequency > 5000) details.cancel();
            else setBands(next);
          }}
        />
      );
    }
    const { getAllByRole, getByRole } = render(
      <div>
        <EqCurve label="Open" defaultValue={BANDS} />
        <EqCurve label="Locked" defaultValue={BANDS} disabled />
        <Held />
      </div>,
    );
    for (const args of [
      ["mid", { frequency: 5 }],
      ["mid", { gain: 40 }],
      ["mid", { q: "wide" }],
      ["mid", { type: "notch" }],
      ["mid", { width: 2 }],
      ["lo", { gain: 3 }],
      ["nope", { gain: 1 }],
      [9, { gain: 1 }],
    ]) {
      const result = await act(() => agent.act({ steps: [{ ref: "Open", action: "setBand", args }] }));
      expect(result.ok).toBe(false);
    }
    expect(getAllByRole("slider", { name: "Band 2" })[0].getAttribute("aria-valuetext")).toBe("Bell, 1 kHz, 0 dB, Q 1");

    const locked = await act(() => agent.act({ steps: [{ ref: "Locked", action: "setBand", args: ["mid", { gain: 2 }] }] }));
    expect(locked.ok).toBe(false);
    expect(getAllByRole("slider", { name: "Band 2" })[1].getAttribute("aria-valuetext")).toBe("Bell, 1 kHz, 0 dB, Q 1");

    const canceled = await act(() => agent.act({ steps: [{ ref: "Held", action: "setBand", args: ["mid", { frequency: 8000 }] }] }));
    expect(canceled.ok).toBe(false);
    expect(canceled.error?.message).toContain("canceled");
    const held = getAllByRole("slider", { name: "Band 2" })[2];
    expect(held.getAttribute("aria-valuenow")).toBe("1000");
    expect(getByRole("group", { name: "Held" })).toBeTruthy();
  });
});
