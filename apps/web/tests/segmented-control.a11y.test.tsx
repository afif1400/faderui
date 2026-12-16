import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";

afterEach(cleanup);

describe("SegmentedControl", () => {
  test("passes axe, navigates with arrow keys, and supports UI SDK agent with disabled refusal", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Field>
          <FieldLabel>View mode</FieldLabel>
          <SegmentedControl defaultValue="list">
            <SegmentedControlItem value="list">List</SegmentedControlItem>
            <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
            <SegmentedControlItem value="board" disabled>
              Board
            </SegmentedControlItem>
          </SegmentedControl>
        </Field>

        <SegmentedControl aria-label="Locked theme" defaultValue="system" disabled>
          <SegmentedControlItem value="light">Light</SegmentedControlItem>
          <SegmentedControlItem value="system">System</SegmentedControlItem>
        </SegmentedControl>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const list = getByRole("radio", { name: "List" });
    const grid = getByRole("radio", { name: "Grid" });
    expect(list.getAttribute("aria-checked")).toBe("true");

    act(() => {
      list.focus();
    });
    expect(document.activeElement).toBe(list);
    fireEvent.keyDown(list, { key: "ArrowRight" });
    expect(grid.getAttribute("aria-checked")).toBe("true");

    const snap = agent.snapshot();
    const viewEntry = snap.find(
      (item) => item.component === "segmented-control" && item.label === "View mode",
    );
    if (!viewEntry) throw new Error("Expected View mode segmented-control in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: viewEntry.ref, action: "setValue", args: ["list"] }] }),
    );
    expect(res.ok).toBe(true);
    expect(list.getAttribute("aria-checked")).toBe("true");

    const lockedEntry = snap.find(
      (item) => item.component === "segmented-control" && item.label === "Locked theme",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked theme", action: "setValue", args: ["light"] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });

  test("takes className as a function of its state on every part", () => {
    render(
      <SegmentedControl aria-label="View" defaultValue="list" showIndicator={false} className={() => "fn-root"}>
        <SegmentedControlIndicator className={() => "fn-indicator"} />
        <SegmentedControlItem value="list" className={() => "fn-item"}>
          List
        </SegmentedControlItem>
      </SegmentedControl>,
    );

    for (const part of ["root", "item", "indicator"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });
});
