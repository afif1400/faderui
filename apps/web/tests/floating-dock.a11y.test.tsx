import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Compass, Inbox, Search } from "lucide-react";
import { MotionConfig } from "motion/react";
import { useState } from "react";
import { FloatingDock, type FloatingDockItem } from "@/components/ui/floating-dock";

afterEach(cleanup);

const ITEMS: FloatingDockItem[] = [
  { id: "explore", label: "Explore", icon: <Compass className="size-4" /> },
  { id: "search", label: "Search", icon: <Search className="size-4" /> },
  { id: "inbox", label: "Inbox", icon: <Inbox className="size-4" /> },
];

function ControlledDock() {
  const [active, setActive] = useState("explore");
  return (
    <div>
      <FloatingDock
        aria-label="Primary dock"
        items={ITEMS}
        activeId={active}
        onActiveChange={setActive}
      />
      <output data-testid="active">{active}</output>
    </div>
  );
}

describe("FloatingDock", () => {
  test("passes axe, supports roving keyboard focus, disables magnification under reduced motion, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const { container, getByTestId } = render(
      <div>
        <ControlledDock />
        <FloatingDock aria-label="Locked dock" disabled items={ITEMS} defaultActiveId="explore" />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const docks = container.querySelectorAll('[data-slot="floating-dock"]');
    const primary = docks[0] as HTMLElement;
    const scoped = within(primary);

    // Roving keyboard focus
    const exploreBtn = scoped.getByRole("button", { name: "Explore" });
    const searchBtn = scoped.getByRole("button", { name: "Search" });
    const inboxBtn = scoped.getByRole("button", { name: "Inbox" });
    expect(exploreBtn.tabIndex).toBe(0);
    expect(searchBtn.tabIndex).toBe(-1);

    exploreBtn.focus();
    fireEvent.keyDown(exploreBtn, { key: "ArrowRight" });
    expect(document.activeElement).toBe(searchBtn);
    expect(searchBtn.tabIndex).toBe(0);

    fireEvent.keyDown(searchBtn, { key: "End" });
    expect(document.activeElement).toBe(inboxBtn);

    fireEvent.click(inboxBtn);
    expect(getByTestId("active").textContent).toBe("inbox");

    // Agent actions
    const snap = agent.snapshot();
    const entries = snap.filter(
      (entry) => entry.component === "floating-dock" && !("offPage" in entry && entry.offPage),
    );
    expect(entries.length).toBe(2);

    const activeDock = entries[0];
    const lockedDock = entries[1];
    if (!activeDock || !lockedDock) throw new Error("Expected two floating-dock entries");
    expect(activeDock.actions).toContain("select");
    expect(activeDock.actions).toContain("next");

    const selectRes = await act(() =>
      agent.act({ steps: [{ ref: activeDock.ref, action: "select", args: ["search"] }] }),
    );
    expect(selectRes.ok).toBe(true);
    expect(getByTestId("active").textContent).toBe("search");

    const nextRes = await act(() =>
      agent.act({ steps: [{ ref: activeDock.ref, action: "next", args: [] }] }),
    );
    expect(nextRes.ok).toBe(true);
    expect(getByTestId("active").textContent).toBe("inbox");

    const badItem = await act(() =>
      agent.act({ steps: [{ ref: activeDock.ref, action: "select", args: ["missing"] }] }),
    );
    expect(badItem.ok).toBe(false);

    const refusedLocked = await act(() =>
      agent.act({ steps: [{ ref: lockedDock.ref, action: "select", args: ["search"] }] }),
    );
    expect(refusedLocked.ok).toBe(false);
  });

  test("disables magnification under reduced motion", () => {
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <FloatingDock aria-label="Reduced dock" items={ITEMS} defaultActiveId="explore" />
      </MotionConfig>,
    );
    const dock = container.querySelector('[data-slot="floating-dock"]');
    expect(dock?.getAttribute("data-magnify")).toBe("off");
  });
});
