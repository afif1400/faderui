import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import {
  NotificationStack,
  type NotificationStackItem,
} from "@/components/ui/notification-stack";

afterEach(cleanup);

const ITEMS: NotificationStackItem[] = [
  { id: "n1", title: "Deploy ready", description: "edge-router live", timestamp: "1m ago" },
  { id: "n2", title: "Checks passed", description: "All 15 cases passed", timestamp: "5m ago" },
  { id: "n3", title: "Registry synced", description: "Catalog validated", timestamp: "12m ago" },
];

function ControlledStack() {
  const [items, setItems] = useState(ITEMS);
  return (
    <div>
      <NotificationStack
        aria-label="Workspace alerts"
        notifications={items}
        onDismiss={(id) => setItems((prev) => prev.filter((item) => item.id !== id))}
        onClearAll={() => setItems([])}
      />
      <output data-testid="count">{items.length}</output>
    </div>
  );
}

describe("NotificationStack", () => {
  test("passes axe, fans out and collapses on Escape, dismisses single and all, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const { container, getByTestId } = render(
      <div>
        <ControlledStack />
        <NotificationStack aria-label="Locked alerts" disabled defaultNotifications={ITEMS} />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const stacks = container.querySelectorAll('[data-slot="notification-stack"]');
    const primary = stacks[0] as HTMLElement;
    const scoped = within(primary);

    // Expand via toggle button and verify axe while expanded
    const expandBtn = scoped.getByRole("button", { name: "Expand notifications" });
    fireEvent.click(expandBtn);
    expect(primary.hasAttribute("data-expanded")).toBe(true);
    expect((await axe(container)).violations).toEqual([]);

    // Escape collapses back into stack
    fireEvent.keyDown(primary, { key: "Escape" });
    expect(primary.hasAttribute("data-expanded")).toBe(false);

    // Agent actions
    const snap = agent.snapshot();
    const entries = snap.filter(
      (entry) =>
        entry.component === "notification-stack" && !("offPage" in entry && entry.offPage),
    );
    expect(entries.length).toBe(2);

    const active = entries[0];
    const locked = entries[1];
    if (!active || !locked) throw new Error("Expected two notification-stack entries");
    expect(active.actions).toContain("expand");
    expect(active.actions).toContain("dismiss");
    expect(active.actions).toContain("clearAll");

    const expandRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "expand", args: [] }] }),
    );
    expect(expandRes.ok).toBe(true);
    expect(primary.hasAttribute("data-expanded")).toBe(true);

    const dismissRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "dismiss", args: ["n2"] }] }),
    );
    expect(dismissRes.ok).toBe(true);
    expect(getByTestId("count").textContent).toBe("2");

    const clearRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "clearAll", args: [] }] }),
    );
    expect(clearRes.ok).toBe(true);
    expect(getByTestId("count").textContent).toBe("0");
    expect((await axe(container)).violations).toEqual([]);

    // Refuses clearing when already empty or disabled
    const refusedEmpty = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "clearAll", args: [] }] }),
    );
    expect(refusedEmpty.ok).toBe(false);

    const refusedLocked = await act(() =>
      agent.act({ steps: [{ ref: locked.ref, action: "dismiss", args: ["n1"] }] }),
    );
    expect(refusedLocked.ok).toBe(false);
  });
});
