import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";

afterEach(cleanup);

type Row = {
  id: string;
  name: string;
  region: string;
  latency: number;
};

const ROWS: Row[] = [
  { id: "r1", name: "edge-router", region: "iad1", latency: 14 },
  { id: "r2", name: "auth-gateway", region: "fra1", latency: 28 },
  { id: "r3", name: "webhook-relay", region: "cdg1", latency: 112 },
];

const COLUMNS: DataTableColumn<Row>[] = [
  { id: "name", header: "Service", hideable: false },
  { id: "region", header: "Region" },
  { id: "latency", header: "Latency", align: "right", accessor: (r) => r.latency },
];

describe("DataTable", () => {
  test("passes axe, supports keyboard sort/filter/row navigation, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const { container } = render(
      <div>
        <DataTable
          caption="Deployments"
          columns={COLUMNS}
          data={ROWS}
          getRowId={(r) => r.id}
          getRowLabel={(r) => r.name}
        />
        <DataTable
          caption="Locked deployments"
          disabled
          columns={COLUMNS}
          data={ROWS}
          getRowId={(r) => r.id}
          getRowLabel={(r) => r.name}
        />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const tables = container.querySelectorAll('[data-slot="data-table"]');
    const primary = tables[0] as HTMLElement;
    const scoped = within(primary);

    // Keyboard row navigation + Space selection
    const rows = primary.querySelectorAll("tbody tr");
    const firstRow = rows[0] as HTMLTableRowElement;
    const secondRow = rows[1] as HTMLTableRowElement;
    firstRow.focus();
    fireEvent.keyDown(firstRow, { key: "ArrowDown" });
    expect(document.activeElement).toBe(secondRow);
    fireEvent.keyDown(secondRow, { key: " " });
    expect(secondRow.hasAttribute("data-selected")).toBe(true);

    // Open column visibility popover and check axe while open
    const columnsBtn = scoped.getByRole("button", { name: /Columns/ });
    fireEvent.click(columnsBtn);
    const regionToggle = within(document.body).getByRole("button", { name: "Region" });
    expect(regionToggle.getAttribute("aria-pressed")).toBe("true");
    expect((await axe(container)).violations).toEqual([]);
    fireEvent.click(regionToggle);
    expect(scoped.queryByRole("columnheader", { name: /Region/ })).toBeNull();

    // Agent snapshot & actions
    const snap = agent.snapshot();
    const entries = snap.filter((item) => item.component === "data-table");
    expect(entries.length).toBe(2);

    const active = entries[0];
    const locked = entries[1];
    if (!active || !locked) throw new Error("Expected two data-table entries");
    expect(active.actions).toContain("sort");
    expect(active.actions).toContain("filter");
    expect(active.actions).toContain("selectRow");

    const sortRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "sort", args: ["latency", "desc"] }] }),
    );
    expect(sortRes.ok).toBe(true);
    const firstBodyCell = primary.querySelector("tbody tr td:nth-child(2)");
    expect(firstBodyCell?.textContent).toBe("webhook-relay");

    const filterRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "filter", args: ["edge"] }] }),
    );
    expect(filterRes.ok).toBe(true);
    expect(primary.querySelectorAll("tbody tr").length).toBe(1);

    const selectRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "selectRow", args: ["r1", true] }] }),
    );
    expect(selectRes.ok).toBe(true);
    expect(primary.querySelector("tbody tr")?.hasAttribute("data-selected")).toBe(true);

    // Refused on invalid column and on disabled table
    const badCol = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "sort", args: ["nonexistent", "asc"] }] }),
    );
    expect(badCol.ok).toBe(false);

    const refusedLocked = await act(() =>
      agent.act({ steps: [{ ref: locked.ref, action: "filter", args: ["edge"] }] }),
    );
    expect(refusedLocked.ok).toBe(false);
  });

  test("agent selectAll only selects rows that pass the current filter", async () => {
    const agent = createAgent();
    const { container } = render(
      <DataTable
        caption="Deployments"
        columns={COLUMNS}
        data={ROWS}
        getRowId={(r) => r.id}
        getRowLabel={(r) => r.name}
      />,
    );
    const table = container.querySelector('[data-slot="data-table"]') as HTMLElement;
    const entry = agent.snapshot().find((candidate) => candidate.component === "data-table");
    if (!entry) throw new Error("Expected a data-table entry");

    for (const step of [
      { action: "filter", args: ["edge"] },
      { action: "selectAll", args: [] },
      { action: "filter", args: [""] },
    ]) {
      const result = await act(() => agent.act({ steps: [{ ref: entry.ref, ...step }] }));
      expect(result.ok).toBe(true);
    }

    const rows = Array.from(table.querySelectorAll("tbody tr"));
    expect(rows.length).toBe(ROWS.length);
    expect(rows.filter((row) => row.hasAttribute("data-selected")).length).toBe(1);
  });

  test("keeps the filter while disabled, and names the scroll hint", () => {
    const filters: string[] = [];
    const table = (disabled: boolean) => (
      <DataTable
        columns={COLUMNS}
        data={ROWS}
        getRowId={(r) => r.id}
        disabled={disabled}
        defaultFilter="zzz"
        onFilterChange={(next) => filters.push(next)}
        labels={{ scrollHint: "More columns" }}
      />
    );
    const width = Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth");
    Object.defineProperty(Element.prototype, "scrollWidth", { configurable: true, value: 900 });

    try {
      const { getByRole, getByText, rerender } = render(table(true));
      const reset = getByRole("button", { name: "Reset filter" }) as HTMLButtonElement;
      expect(reset.disabled).toBe(true);
      fireEvent.click(reset);
      expect(filters).toEqual([]);
      expect(getByText("More columns")).toBeTruthy();

      rerender(table(false));
      fireEvent.click(getByRole("button", { name: "Reset filter" }));
      expect(filters).toEqual([""]);
    } finally {
      if (width) Object.defineProperty(Element.prototype, "scrollWidth", width);
    }
  });

  test("sorts empty values last in both directions", () => {
    const data = [null, "Cy", undefined, "Bob"].map((name, index) => ({ id: `${index}`, name }));
    const { container, getByRole } = render(
      <DataTable
        columns={[{ id: "name", header: "Name", accessor: (row: (typeof data)[number]) => row.name }]}
        data={data}
        getRowId={(row) => row.id}
        selectable={false}
      />,
    );
    const names = () =>
      [...container.querySelectorAll("tbody tr")].map((row) => row.textContent?.trim() ?? "");

    fireEvent.click(getByRole("button", { name: /Sort by Name/ }));
    expect(names()).toEqual(["Bob", "Cy", "", ""]);
    fireEvent.click(getByRole("button", { name: /Sort by Name/ }));
    expect(names()).toEqual(["Cy", "Bob", "", ""]);
  });
});
