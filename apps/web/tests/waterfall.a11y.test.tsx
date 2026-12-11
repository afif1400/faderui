import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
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
});
