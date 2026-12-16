import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  visibleWaterfallRows,
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallCell,
  WaterfallColumnHeader,
  type WaterfallData,
  WaterfallHeaderRow,
  WaterfallIndicator,
  WaterfallMark,
  WaterfallRow,
  WaterfallRowHeader,
  WaterfallTick,
} from "@/components/ui/waterfall";

afterEach(cleanup);

const TRACE: WaterfallData = [
  {
    value: "root",
    label: "GET /app",
    start: 0,
    duration: 500,
    children: [
      { value: "auth", label: "auth.check", start: 20, duration: 80 },
      { value: "data", label: "db.fetch", start: 120, duration: 240 },
    ],
  },
  { value: "metrics", label: "POST /beacon", start: 520, duration: 90 },
];

const ALL_SPANS = TRACE.flatMap((span) => [span, ...(span.children ?? [])]);

describe("Waterfall", () => {
  test("passes axe, expands/selects spans via pointer and keyboard, and supports UI SDK agent", async () => {
    const agent = createAgent();
    const selected: Array<string | null> = [];

    const { container, getByRole } = render(
      <Waterfall
        aria-label="App trace"
        items={TRACE}
        columns={3}
        labels={{ barLabel: "Offset {start}, span {duration}" }}
        onValueChange={(next) => {
          selected.push(next);
        }}
      >
        <WaterfallHeaderRow>
          <WaterfallColumnHeader>Span</WaterfallColumnHeader>
          <WaterfallColumnHeader>Duration</WaterfallColumnHeader>
          <WaterfallColumnHeader aria-label="Timeline">
            <WaterfallAxis maxTicks={4} />
            <WaterfallMark time={250}>TTFB</WaterfallMark>
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>
        {ALL_SPANS.map((span) => (
          <WaterfallRow key={span.value} value={span.value}>
            <WaterfallRowHeader>
              {span.children?.length ? <WaterfallIndicator /> : null}
              <span>{span.label}</span>
            </WaterfallRowHeader>
            <WaterfallCell>{span.duration} ms</WaterfallCell>
            <WaterfallBar />
          </WaterfallRow>
        ))}
      </Waterfall>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const treegrid = getByRole("treegrid", { name: "App trace" });
    expect(treegrid).toBeTruthy();

    const rootRow = getByRole("row", { name: /GET \/app/ });
    expect(rootRow.getAttribute("aria-expanded")).toBe("false");

    // Expand via Right arrow on focused row.
    act(() => {
      rootRow.focus();
    });
    fireEvent.keyDown(rootRow, { key: "ArrowRight" });
    expect(rootRow.getAttribute("aria-expanded")).toBe("true");

    // Select via Enter.
    fireEvent.keyDown(rootRow, { key: "Enter" });
    expect(selected.at(-1)).toBe("root");

    // Verify localized bar label rendered on the gridcell.
    const rootBar = rootRow.querySelector('[data-slot="waterfall-bar"]');
    expect(rootBar?.getAttribute("aria-label")).toContain("Offset");
    expect((await axe(container)).violations).toEqual([]);

    // Verify UI SDK agent actions.
    const snap = agent.snapshot();
    const wfEntry = snap.find(
      (item) => item.component === "waterfall" && item.label === "App trace",
    );
    if (!wfEntry) throw new Error("Expected App trace waterfall in agent snapshot");

    const selectRes = await act(() =>
      agent.act({ steps: [{ ref: wfEntry.ref, action: "setValue", args: ["data"] }] }),
    );
    expect(selectRes.ok).toBe(true);
    expect(selected.at(-1)).toBe("data");

    const collapseRes = await act(() =>
      agent.act({ steps: [{ ref: wfEntry.ref, action: "collapseAll", args: [] }] }),
    );
    expect(collapseRes.ok).toBe(true);
    expect(rootRow.getAttribute("aria-expanded")).toBe("false");
  });

  test("takes className as a function of its state on every part", () => {
    const { container } = render(
      <Waterfall items={TRACE} columns={3} className={() => "fn-root"}>
        <WaterfallHeaderRow className={() => "fn-header-row"}>
          <WaterfallColumnHeader className={() => "fn-column-header"}>Span</WaterfallColumnHeader>
          <WaterfallColumnHeader aria-label="Timeline">
            <WaterfallAxis className={() => "fn-axis"}>
              <WaterfallTick time={100} className={() => "fn-tick"}>
                100
              </WaterfallTick>
            </WaterfallAxis>
            <WaterfallMark time={250} className={() => "fn-mark"}>
              TTFB
            </WaterfallMark>
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>
        <WaterfallRow value="root" className={(state) => (state.branch ? "fn-row" : "fn-leaf")}>
          <WaterfallRowHeader className={() => "fn-row-header"}>
            <WaterfallIndicator className={() => "fn-indicator"} />
            Root
          </WaterfallRowHeader>
          <WaterfallCell className={() => "fn-cell"}>500 ms</WaterfallCell>
          <WaterfallBar className={() => "fn-bar"} />
        </WaterfallRow>
      </Waterfall>,
    );
    expect(container.querySelector(".fn-root")?.className).toContain("rounded-xl");
    for (const part of [
      "header-row",
      "column-header",
      "axis",
      "tick",
      "mark",
      "row",
      "row-header",
      "indicator",
      "cell",
      "bar",
    ]) {
      const element = container.querySelector(`.fn-${part}`);
      expect(element?.getAttribute("data-slot")).toBe(`waterfall-${part}`);
      expect(element?.classList.length).toBeGreaterThan(1);
    }
  });

  test("keeps a disabled span from being selected or toggled by pointer, keyboard, or agent", async () => {
    const agent = createAgent();
    const selected: Array<string | null> = [];
    const toggled: string[][] = [];
    const { container, getByRole } = render(
      <Waterfall
        aria-label="Locked trace"
        items={[
          {
            value: "locked",
            label: "locked",
            start: 0,
            duration: 5,
            disabled: true,
            children: [{ value: "child", label: "child", start: 1, duration: 2 }],
          },
          {
            value: "open",
            label: "open",
            start: 5,
            duration: 5,
            children: [{ value: "leaf", label: "leaf", start: 6, duration: 2 }],
          },
        ]}
        onValueChange={(next) => selected.push(next)}
        onExpandedChange={(next) => toggled.push(next)}
      />,
    );
    const locked = getByRole("row", { name: /locked/ });
    const open = getByRole("row", { name: /open/ });
    expect(locked.getAttribute("aria-disabled")).toBe("true");
    expect(open.hasAttribute("aria-disabled")).toBe(false);
    expect((await axe(container)).violations).toEqual([]);

    fireEvent.click(locked);
    fireEvent.click(locked.querySelector('[data-slot="waterfall-indicator"]') as HTMLElement);
    act(() => locked.focus());
    fireEvent.keyDown(locked, { key: "ArrowRight" });
    fireEvent.keyDown(locked, { key: "Enter" });

    const entry = agent.snapshot().find((item) => item.component === "waterfall");
    if (!entry) throw new Error("Expected waterfall in agent snapshot");
    for (const action of ["setValue", "expand"]) {
      const refused = await act(() =>
        agent.act({ steps: [{ ref: entry.ref, action, args: ["locked"] }] }),
      );
      expect(refused.ok).toBe(false);
    }
    expect(locked.getAttribute("aria-expanded")).toBe("false");
    expect(locked.getAttribute("aria-selected")).toBeNull();
    expect(selected).toEqual([]);
    expect(toggled).toEqual([]);

    // Other spans still work, before and after an expand.
    fireEvent.click(open.querySelector('[data-slot="waterfall-indicator"]') as HTMLElement);
    expect(open.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(open.querySelector('[data-slot="waterfall-indicator"]') as HTMLElement);
    expect(open.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(open);
    expect(selected).toContain("open");
    expect(toggled).toEqual([["open"], []]);
  });

  test("visibleWaterfallRows returns each row's zero-based depth and whether it has children", () => {
    expect(
      visibleWaterfallRows(TRACE, ["root"]).map((row) => [row.item.value, row.depth, row.hasChildren]),
    ).toEqual([
      ["root", 0, true],
      ["auth", 1, false],
      ["data", 1, false],
      ["metrics", 0, false],
    ]);
  });

  test("places the bar in the timeline column when items render the rows with three columns", () => {
    const { container, rerender } = render(<Waterfall items={TRACE} columns={3} />);
    const bar = () => container.querySelector('[data-slot="waterfall-bar"]');
    expect(bar()?.classList.contains("col-start-3")).toBe(true);
    rerender(<Waterfall items={TRACE} />);
    expect(bar()?.classList.contains("col-start-3")).toBe(false);
  });
});
