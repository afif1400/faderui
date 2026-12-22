import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { SortableList, type SortableListItemData } from "@/components/ui/sortable-list";

afterEach(cleanup);

const ITEMS: SortableListItemData[] = [
  { id: "first", label: "Lint", description: "Check types and rules" },
  { id: "second", label: "Test", description: "Run accessibility suite" },
  { id: "third", label: "Build", description: "Prerender static pages" },
];

function ControlledSortable() {
  const [items, setItems] = useState(ITEMS);
  return (
    <div>
      <SortableList aria-label="Pipeline steps" items={items} onReorder={setItems} />
      <output data-testid="order">{items.map((item) => item.id).join(",")}</output>
    </div>
  );
}

describe("SortableList", () => {
  test("passes axe, supports keyboard grab/move/cancel/drop, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const { container, getByTestId } = render(
      <div>
        <ControlledSortable />
        <SortableList aria-label="Locked steps" disabled defaultItems={ITEMS} />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const lists = container.querySelectorAll('[data-slot="sortable-list"]');
    const primary = lists[0] as HTMLElement;
    const scoped = within(primary);

    // Keyboard grab, move down, drop
    const lintHandle = scoped.getByRole("button", { name: "Reorder Lint" });
    fireEvent.keyDown(lintHandle, { key: " " });
    expect(lintHandle.getAttribute("aria-pressed")).toBe("true");
    fireEvent.keyDown(lintHandle, { key: "ArrowDown" });
    expect(getByTestId("order").textContent).toBe("second,first,third");
    fireEvent.keyDown(lintHandle, { key: "Enter" });
    expect(lintHandle.getAttribute("aria-pressed")).toBe("false");

    // Keyboard grab, move down, Escape restores order
    fireEvent.keyDown(lintHandle, { key: "Enter" });
    fireEvent.keyDown(lintHandle, { key: "ArrowDown" });
    expect(getByTestId("order").textContent).toBe("second,third,first");
    fireEvent.keyDown(lintHandle, { key: "Escape" });
    expect(getByTestId("order").textContent).toBe("second,first,third");

    // Agent actions
    const snap = agent.snapshot();
    const entries = snap.filter(
      (entry) => entry.component === "sortable-list" && !("offPage" in entry && entry.offPage),
    );
    expect(entries.length).toBe(2);

    const active = entries[0];
    const locked = entries[1];
    if (!active || !locked) throw new Error("Expected two sortable-list entries");
    expect(active.actions).toContain("reorder");
    expect(active.actions).toContain("moveUp");
    expect(active.actions).toContain("moveDown");

    const reorderRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "reorder", args: ["third", 0] }] }),
    );
    expect(reorderRes.ok).toBe(true);
    expect(getByTestId("order").textContent).toBe("third,second,first");

    const moveDownRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "moveDown", args: ["third"] }] }),
    );
    expect(moveDownRes.ok).toBe(true);
    expect(getByTestId("order").textContent).toBe("second,third,first");

    const badIndex = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "reorder", args: ["third", 99] }] }),
    );
    expect(badIndex.ok).toBe(false);

    const refusedLocked = await act(() =>
      agent.act({ steps: [{ ref: locked.ref, action: "moveDown", args: ["first"] }] }),
    );
    expect(refusedLocked.ok).toBe(false);
  });

  test("step buttons stay focusable when an item reaches the end of the list", () => {
    const { container, getByTestId } = render(<ControlledSortable />);
    const scoped = within(container);

    fireEvent.click(scoped.getByRole("button", { name: "Move down: Test" }));
    expect(getByTestId("order").textContent).toBe("first,third,second");

    // A natively disabled button would drop keyboard focus to the page.
    const atEnd = scoped.getByRole("button", { name: "Move down: Test" }) as HTMLButtonElement;
    expect(atEnd.disabled).toBe(false);
    expect(atEnd.getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(atEnd);
    expect(getByTestId("order").textContent).toBe("first,third,second");
  });

  test("an agent's move fails when a controlled list keeps its order", async () => {
    const agent = createAgent();
    const asked: string[] = [];
    const { container } = render(
      <SortableList
        items={ITEMS}
        onReorder={(next) => asked.push(next.map((item) => item.id).join(","))}
      />,
    );
    const entry = () => agent.snapshot().find((item) => item.component === "sortable-list");
    const ref = entry()?.ref;
    if (!ref) throw new Error("Expected sortable-list in agent snapshot");

    const refused = await act(() =>
      agent.act({ steps: [{ ref, action: "moveDown", args: ["first"] }] }),
    );
    expect(asked).toEqual(["second,first,third"]);
    expect(refused.ok).toBe(false);

    const onPage = [...container.querySelectorAll("li p:first-child")].map((el) => el.textContent);
    expect(onPage).toEqual(["Lint", "Test", "Build"]);
    expect(entry()).toMatchObject({ order: ["first", "second", "third"] });
  });

  test("announces a keyboard or step-button move only once the page shows it", () => {
    let latest: SortableListItemData[] = [];
    const ask = (next: SortableListItemData[]) => {
      latest = next;
    };
    const { getByRole, rerender } = render(<SortableList items={ITEMS} onReorder={ask} />);
    const said = () => getByRole("status").textContent;

    // The app keeps its order, so there is no move to announce.
    fireEvent.click(getByRole("button", { name: "Move down: Lint" }));
    expect(latest.map((item) => item.id)).toEqual(["second", "first", "third"]);
    expect(said()).toBe("");
    const handle = getByRole("button", { name: "Reorder Lint" });
    fireEvent.keyDown(handle, { key: " " });
    fireEvent.keyDown(handle, { key: "ArrowDown" });
    expect(said()).toStartWith("Picked up Lint, 1 of 3.");

    // An app that takes the move later, like after a request, still gets it announced.
    rerender(<SortableList items={latest} onReorder={ask} />);
    expect(said()).toBe("Lint moved to position 2 of 3.");
  });

  test("onReorder stays quiet when a pick-up is cancelled without a move", () => {
    const orders: string[] = [];
    const { getByRole } = render(
      <SortableList
        defaultItems={ITEMS}
        onReorder={(next) => orders.push(next.map((item) => item.id).join(","))}
      />,
    );
    const handle = getByRole("button", { name: "Reorder Lint" });
    fireEvent.keyDown(handle, { key: " " });
    fireEvent.keyDown(handle, { key: "Escape" });
    expect(orders).toEqual([]);
    expect(getByRole("status").textContent).toBe("Reordering cancelled.");

    fireEvent.keyDown(handle, { key: " " });
    fireEvent.keyDown(handle, { key: "ArrowDown" });
    expect(getByRole("status").textContent).toBe("Lint moved to position 2 of 3.");
    fireEvent.keyDown(handle, { key: "Escape" });
    expect(orders).toEqual(["second,first,third", "first,second,third"]);
  });

  test("a fast drag past several rows lands where the pointer is, in one change", () => {
    const orders: string[][] = [];
    const { container } = render(
      <SortableList
        defaultItems={["a", "b", "c", "d"].map((id) => ({ id, label: id }))}
        onReorder={(next) => orders.push(next.map((item) => item.id))}
      />,
    );
    // Rows 40 px tall with the list's 8 px gap.
    const rows = () => [...container.querySelectorAll<HTMLElement>('[data-slot="sortable-list-item"]')];
    for (const row of rows()) {
      row.getBoundingClientRect = () => new DOMRect(0, rows().indexOf(row) * 48, 200, 40);
    }
    const drag = (id: string, from: number, to: number) => {
      const handle = container.querySelector(`[aria-label="Reorder ${id}"]`) as HTMLElement;
      fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientY: from });
      fireEvent.pointerMove(window, { pointerId: 1, clientY: to });
      fireEvent.pointerUp(window, { pointerId: 1, clientY: to });
    };
    drag("a", 20, 170);
    expect(orders).toEqual([["b", "c", "d", "a"]]);
    drag("d", 116, 5);
    expect(orders.slice(1)).toEqual([["d", "b", "c", "a"]]);
  });
});
