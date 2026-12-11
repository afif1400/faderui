import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { SaveIndicator, type SaveIndicatorStatus } from "@/components/micro/save-indicator";

afterEach(cleanup);

describe("SaveIndicator", () => {
  test("passes axe and transitions cleanly across idle, saving, saved, and error", async () => {
    const statuses: SaveIndicatorStatus[] = ["idle", "saving", "saved", "error"];
    const { container, rerender } = render(<SaveIndicator status="idle" />);

    for (const status of statuses) {
      rerender(<SaveIndicator status={status} />);
      const output = container.querySelector("output");
      expect(output?.getAttribute("data-status")).toBe(status);
      expect((await axe(container)).violations).toEqual([]);
    }

    rerender(<SaveIndicator status="saved" labels={{ saved: "Draft synced" }} />);
    expect(container.textContent).toContain("Draft synced");
    expect((await axe(container)).violations).toEqual([]);
  });
});
