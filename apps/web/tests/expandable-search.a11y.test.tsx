import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ExpandableSearch } from "@/components/micro/expandable-search";

afterEach(cleanup);

describe("ExpandableSearch", () => {
  test("passes axe, opens and collapses on Escape, and supports UI SDK agent actions", async () => {
    const agent = createAgent();
    const queries: string[] = [];

    const { container, getByRole, queryByRole } = render(
      <div>
        <ExpandableSearch onQueryChange={(q) => queries.push(q)} />
        <ExpandableSearch disabled labels={{ open: "Locked search" }} />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const trigger = getByRole("button", { name: "Open search" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(trigger);
    const input = getByRole("searchbox", { name: "Search query" }) as HTMLInputElement;
    expect((await axe(container)).violations).toEqual([]);

    fireEvent.change(input, { target: { value: "spring" } });
    expect(input.value).toBe("spring");
    expect(queries).toContain("spring");

    fireEvent.keyDown(input, { key: "Escape" });
    await waitFor(() => {
      expect(Boolean(queryByRole("searchbox", { name: "Search query" }))).toBe(false);
    });

    const entries = agent.snapshot().filter((item) => item.component === "expandable-search");
    const activeEntry = entries[0];
    const lockedEntry = entries[1];
    if (!activeEntry || !lockedEntry) throw new Error("Expected expandable-search entries in agent snapshot");

    const openRes = await act(() =>
      agent.act({
        steps: [
          { ref: activeEntry.ref, action: "open" },
          { ref: activeEntry.ref, action: "setQuery", args: ["tokens"] },
        ],
      }),
    );
    expect(openRes.ok).toBe(true);
    expect((getByRole("searchbox", { name: "Search query" }) as HTMLInputElement).value).toBe("tokens");

    const closeRes = await act(() =>
      agent.act({ steps: [{ ref: activeEntry.ref, action: "close" }] }),
    );
    expect(closeRes.ok).toBe(true);

    const refused = await act(() =>
      agent.act({ steps: [{ ref: lockedEntry.ref, action: "open" }] }),
    );
    expect(refused.ok).toBe(false);
  });
});
