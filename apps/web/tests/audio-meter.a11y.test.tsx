import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { AudioMeter } from "@/components/micro/audio-meter";

afterEach(cleanup);

describe("AudioMeter", () => {
  test("passes axe and follows the level with a held peak and a latching clip", async () => {
    const { container, getByRole, rerender } = render(<AudioMeter label="Master" level={0.25} />);

    expect((await axe(container)).violations).toEqual([]);
    const meter = getByRole("meter", { name: "Master" });
    expect(meter.getAttribute("aria-valuenow")).toBe("25");
    expect(meter.getAttribute("aria-valuetext")).toBe("25%, peak 25%");
    expect(container.querySelectorAll("[data-lit]").length).toBe(6);
    // The last 15% of the segments are marked as the danger zone.
    expect(container.querySelectorAll("[data-hot]").length).toBe(4);

    rerender(<AudioMeter label="Master" level={0.75} />);
    rerender(<AudioMeter label="Master" level={0.5} />);
    // The peak holds above the falling level.
    expect(meter.getAttribute("aria-valuenow")).toBe("50");
    expect(meter.getAttribute("aria-valuetext")).toBe("50%, peak 75%");
    expect(container.querySelectorAll("[data-lit]").length).toBe(12);

    const reset = getByRole("button", { name: "Reset clip indicator" });
    expect(reset.getAttribute("aria-disabled")).toBe("true");

    rerender(<AudioMeter label="Master" level={1.1} />);
    rerender(<AudioMeter label="Master" level={0.3} />);
    expect(reset.hasAttribute("data-clipped")).toBe(true);
    expect(reset.getAttribute("aria-disabled")).toBe(null);
    expect(meter.getAttribute("aria-valuetext")).toBe("30%, peak 100%, clipped");
    expect(container.querySelector("[data-meter-status]")?.textContent).toBe("Clipped");
    expect((await axe(container)).violations).toEqual([]);

    reset.focus();
    fireEvent.click(reset);
    expect(reset.hasAttribute("data-clipped")).toBe(false);
    expect(document.activeElement).toBe(reset);
    expect(meter.getAttribute("aria-valuetext")).toBe("30%, peak 30%");
  });

  test("the held peak falls back when the level stays steady", async () => {
    const { getByRole, rerender } = render(<AudioMeter label="Master" level={0.8} peakHoldMs={30} />);
    const meter = getByRole("meter", { name: "Master" });
    // The signal drops to silence and then sends nothing new.
    rerender(<AudioMeter label="Master" level={0} peakHoldMs={30} />);
    expect(meter.getAttribute("aria-valuetext")).toBe("0%, peak 80%");
    await act(() => new Promise((resolve) => setTimeout(resolve, 90)));
    expect(meter.getAttribute("aria-valuetext")).toBe("0%, peak 0%");
  });

  test("scope variant renders a line, and the agent resets the clip only after one", async () => {
    const agent = createAgent();
    const { container, getByRole, rerender } = render(
      <AudioMeter aria-label="Bus A" variant="scope" level={0.4} samples={[0, 0.5, -0.5, 0.2]} />,
    );
    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("group", { name: "Bus A" })).toBeDefined();
    expect(container.querySelector("svg path")?.getAttribute("d")).toContain("M0.0");

    const entry = agent.snapshot().find((item) => item.component === "audio-meter");
    if (!entry) throw new Error("Expected audio-meter in the agent snapshot");

    const early = await act(() => agent.act({ steps: [{ ref: entry.ref, action: "resetClip" }] }));
    expect(early.ok).toBe(false);

    rerender(<AudioMeter aria-label="Bus A" variant="scope" level={1} />);
    const meter = getByRole("meter", { name: "Level" });
    expect(meter.getAttribute("aria-valuetext")).toContain("clipped");

    const done = await act(() => agent.act({ steps: [{ ref: entry.ref, action: "resetClip" }] }));
    expect(done.ok).toBe(true);
    expect(meter.getAttribute("aria-valuetext")).not.toContain("clipped");
  });

  test("draws as many segments as asked for, down to one", () => {
    const { container, rerender } = render(<AudioMeter label="Master" level={1} segments={2} />);
    expect(container.querySelectorAll("[data-lit]").length).toBe(2);
    rerender(<AudioMeter label="Master" level={1} segments={1} />);
    expect(container.querySelectorAll("[data-lit]").length).toBe(1);
    rerender(<AudioMeter label="Master" level={1} segments={0} />);
    expect(container.querySelectorAll("[data-lit]").length).toBe(1);
  });
});
