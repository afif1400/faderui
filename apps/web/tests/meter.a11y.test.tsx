import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@/components/ui/meter";

afterEach(cleanup);

describe("Meter", () => {
  test("passes axe and computes success, warning, and destructive tones from low/high/optimum thresholds", async () => {
    const { container, getByRole } = render(
      <div className="flex flex-col gap-4">
        <Meter value={35} low={60} high={85} optimum={20}>
          <MeterLabel>Storage healthy</MeterLabel>
          <MeterValue />
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>
        <Meter value={72} low={60} high={85} optimum={20}>
          <MeterLabel>Storage elevated</MeterLabel>
          <MeterValue />
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>
        <Meter
          value={92}
          min={0}
          max={100}
          low={60}
          high={85}
          optimum={20}
          format={{ style: "unit", unit: "gigabyte" }}
        >
          <MeterLabel>Storage critical</MeterLabel>
          <MeterValue />
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const healthy = getByRole("meter", { name: "Storage healthy" });
    const elevated = getByRole("meter", { name: "Storage elevated" });
    const critical = getByRole("meter", { name: "Storage critical" });

    expect(healthy.getAttribute("data-tone")).toBe("success");
    expect(elevated.getAttribute("data-tone")).toBe("warning");
    expect(critical.getAttribute("data-tone")).toBe("destructive");
    expect(critical.getAttribute("aria-valuenow")).toBe("92");
    expect(critical.querySelector('[data-slot="meter-value"]')?.textContent).toContain("92");
  });

  test("takes className as a function of the state on every part", () => {
    render(
      <Meter value={40} className={() => "fn-root"}>
        <MeterLabel className={() => "fn-label"}>Storage</MeterLabel>
        <MeterValue className={() => "fn-value"} />
        <MeterTrack className={() => "fn-track"}>
          <MeterIndicator className={() => "fn-indicator"} />
        </MeterTrack>
      </Meter>,
    );

    const parts = ["root", "label", "value", "track", "indicator"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });
});
