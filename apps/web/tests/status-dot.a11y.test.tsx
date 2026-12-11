import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { StatusDot, type StatusDotState } from "@/components/micro/status-dot";

afterEach(cleanup);

describe("StatusDot", () => {
  test("passes axe across all states and icon-only mode", async () => {
    const states: StatusDotState[] = ["online", "busy", "away", "offline", "syncing"];
    const { container, rerender } = render(
      <div>
        {states.map((status) => (
          <StatusDot key={status} status={status} />
        ))}
        <StatusDot status="online" showLabel={false} />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);
    const pills = within(container).getAllByRole("status");
    expect(pills.length).toBe(6);
    expect(pills[0]?.getAttribute("data-status")).toBe("online");
    expect(pills[5]?.getAttribute("aria-label")).toBe("Status: Online");

    rerender(<StatusDot status="syncing" labels={{ syncing: "Synchronizing" }} />);
    expect(container.textContent).toContain("Synchronizing");
    expect((await axe(container)).violations).toEqual([]);
  });
});
