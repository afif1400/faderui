import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { StatCard } from "@/components/ui/stat-card";

afterEach(cleanup);

const usd = (value: number) => `$${value.toLocaleString("en-US")}`;

describe("StatCard", () => {
  test("passes axe and says the value and the change in words", async () => {
    const { container, getByRole, rerender } = render(
      <StatCard label="Revenue" value={48210} formatValue={usd} change={12.4} trend={[3, 5, 4, 8]} />,
    );
    const card = getByRole("group", { name: "Revenue" });
    const change = () => card.querySelector("[data-direction]");
    const spoken = () => [...card.querySelectorAll(".sr-only")].map((item) => item.textContent);

    expect((await axe(container)).violations).toEqual([]);
    expect(spoken()).toContain("$48,210");
    expect(spoken()).toContain("Up 12.4%");
    expect(change()?.getAttribute("data-tone")).toBe("positive");
    expect(card.querySelector("[data-stat-trend]")?.getAttribute("aria-hidden")).toBe("true");

    // A fall reads as a fall, and the app can say it is good news.
    rerender(<StatCard label="Revenue" value={40000} formatValue={usd} change={-3} tone="positive" trend={[3]} />);
    expect(spoken()).toContain("$40,000");
    expect(spoken()).toContain("Down 3%");
    expect(change()?.getAttribute("data-direction")).toBe("down");
    expect(change()?.getAttribute("data-tone")).toBe("positive");
    expect(card.querySelector("[data-stat-trend]") === null).toBe(true);

    rerender(<StatCard label="Revenue" value={40000} change={0} />);
    expect(spoken()).toContain("No change");
    expect(change()?.getAttribute("data-tone")).toBe("neutral");

    rerender(<StatCard label="Revenue" value={40000} />);
    expect(change() === null).toBe(true);
    expect((await axe(container)).violations).toEqual([]);
  });

  test("draws a trend that stays inside its box, flat or not", () => {
    const { container, rerender } = render(<StatCard label="Load" value={1} trend={[2, 9, 9, 1, 4]} />);
    const heights = () => {
      const line = container.querySelector("[data-stat-trend] path[stroke]")?.getAttribute("d") ?? "";
      const numbers = (line.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
      return numbers.filter((_, index) => index % 2 === 1);
    };
    expect(heights().length).toBe(1 + 4 * 3);
    for (const y of heights()) {
      expect(y).toBeGreaterThanOrEqual(5);
      expect(y).toBeLessThanOrEqual(43);
    }
    rerender(<StatCard key="flat" label="Load" value={1} trend={[7, 7, 7]} />);
    expect([...new Set(heights())]).toEqual([24]);
  });

  test("an agent reads the label, the value and the change as they are now", async () => {
    const agent = createAgent();
    const { rerender } = render(<StatCard label="Revenue" value={48210} formatValue={usd} change={12.4} />);
    const read = () => agent.snapshot().filter((item) => item.component === "stat-card" && !item.offPage);

    expect(read() as unknown[]).toEqual([
      {
        ref: expect.any(String),
        component: "stat-card",
        label: "Revenue",
        value: 48210,
        formatted: "$48,210",
        change: 12.4,
        direction: "up",
        tone: "positive",
        actions: [],
      },
    ]);
    await act(async () => rerender(<StatCard label="Revenue" value={45960} formatValue={usd} change={-4.7} />));
    expect(read()[0]).toMatchObject({
      value: 45960,
      formatted: "$45,960",
      change: -4.7,
      direction: "down",
      tone: "negative",
    });
  });
});
