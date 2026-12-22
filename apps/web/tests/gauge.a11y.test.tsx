import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Gauge, type GaugeZone } from "@/components/ui/gauge";

afterEach(cleanup);

const ZONES: GaugeZone[] = [
  { from: 20, to: 45, label: "Cool", tone: "accent" },
  { from: 45, to: 75, label: "Normal", tone: "success" },
  { from: 75, to: 105, label: "Hot", tone: "destructive" },
];

describe("Gauge", () => {
  test("passes axe as a named meter whose value text holds the unit and the zone", async () => {
    const { container, getByRole, rerender } = render(
      <Gauge label="CPU temperature" value={58} min={20} max={105} unit="°C" zones={ZONES} />,
    );
    const meter = getByRole("meter", { name: "CPU temperature" });
    expect(meter.getAttribute("aria-valuenow")).toBe("58");
    expect(meter.getAttribute("aria-valuemin")).toBe("20");
    expect(meter.getAttribute("aria-valuemax")).toBe("105");
    expect(meter.getAttribute("aria-valuetext")).toBe("58 °C, Normal");
    expect((await axe(container)).violations).toEqual([]);

    // A shared boundary belongs to the later zone, and the zone is said in words.
    rerender(<Gauge label="CPU temperature" value={75} min={20} max={105} unit="°C" zones={ZONES} />);
    expect(meter.getAttribute("aria-valuetext")).toBe("75 °C, Hot");
    expect(meter.textContent).toContain("Hot");

    // Past the end: the needle is pinned, the value is still said as it is.
    rerender(<Gauge label="CPU temperature" value={130} min={20} max={105} unit="°C" zones={ZONES} />);
    expect(meter.getAttribute("aria-valuenow")).toBe("105");
    expect(meter.getAttribute("aria-valuetext")).toBe("130 °C");
    expect((await axe(container)).violations).toEqual([]);
  });

  test("handles no zones, an equal min and max, and a hidden label", async () => {
    const { container, getByRole } = render(
      <div>
        <Gauge label="Load" value={40} />
        <Gauge label="Flat" value={5} min={5} max={5} variant="circle" />
        <Gauge aria-label="Battery" value={64} unit="%" showRange={false} />
      </div>,
    );
    expect(getByRole("meter", { name: "Load" }).getAttribute("aria-valuetext")).toBe("40");
    expect(getByRole("meter", { name: "Flat" }).getAttribute("aria-valuenow")).toBe("5");
    const battery = getByRole("meter", { name: "Battery" });
    expect(battery.getAttribute("aria-valuetext")).toBe("64 %");
    expect(battery.textContent).not.toContain("100");
    expect(getByRole("meter", { name: "Load" }).textContent).toContain("100");
    expect((await axe(container)).violations).toEqual([]);
  });

  test("an agent reads the value, range and zone as they are now", async () => {
    const agent = createAgent();
    const { rerender } = render(<Gauge label="CPU temperature" value={58} min={20} max={105} unit="°C" zones={ZONES} />);
    const read = () => agent.snapshot().filter((item) => item.component === "gauge" && !item.offPage);

    expect(read() as unknown[]).toEqual([
      {
        ref: expect.any(String),
        component: "gauge",
        label: "CPU temperature",
        value: 58,
        min: 20,
        max: 105,
        unit: "°C",
        zone: "Normal",
        formatted: "58",
        actions: [],
      },
    ]);
    await act(async () => rerender(<Gauge label="CPU temperature" value={96} min={20} max={105} unit="°C" zones={ZONES} />));
    expect(read()[0]).toMatchObject({ value: 96, zone: "Hot", formatted: "96" });

    // Nothing to operate: a step that tries is refused and the reading stays.
    const refused = await act(() => agent.act({ steps: [{ ref: "CPU temperature", action: "setValue", args: [40] }] }));
    expect(refused.ok).toBe(false);
    expect(read()[0]).toMatchObject({ value: 96 });
  });
});
