import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { DisclosureChevron } from "@/components/micro/disclosure-chevron";

afterEach(cleanup);

describe("DisclosureChevron", () => {
  test("passes axe, toggles aria-expanded, and supports UI SDK agent actions", async () => {
    const agent = createAgent();
    const states: boolean[] = [];

    const { container, getByRole } = render(
      <div>
        <DisclosureChevron controls="details-panel" onExpandedChange={(next) => states.push(next)}>
          Show details
        </DisclosureChevron>
        <div id="details-panel">Panel content</div>
        <DisclosureChevron disabled>Locked disclosure</DisclosureChevron>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const btn = getByRole("button", { name: "Show details" });
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    expect(btn.getAttribute("aria-controls")).toBe("details-panel");

    fireEvent.click(btn);
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    expect(btn.hasAttribute("data-expanded")).toBe(true);

    const entry = agent
      .snapshot()
      .find((item) => item.component === "disclosure-chevron" && item.label?.includes("Show details"));
    if (!entry) throw new Error("Expected Show details in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setExpanded", args: [false] }] }),
    );
    expect(res.ok).toBe(true);
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    expect(states).toEqual([true, false]);

    const locked = agent
      .snapshot()
      .find((item) => item.component === "disclosure-chevron" && item.label?.includes("Locked disclosure"));
    if (!locked) throw new Error("Expected Locked disclosure in agent snapshot");

    const refused = await act(() => agent.act({ steps: [{ ref: locked.ref, action: "toggle" }] }));
    expect(refused.ok).toBe(false);
  });

  test("syncs controlled expanded prop", () => {
    const { getByRole, rerender } = render(
      <DisclosureChevron expanded={true}>Controlled section</DisclosureChevron>,
    );
    const btn = getByRole("button", { name: "Controlled section" });
    expect(btn.getAttribute("aria-expanded")).toBe("true");

    rerender(<DisclosureChevron expanded={false}>Controlled section</DisclosureChevron>);
    expect(btn.getAttribute("aria-expanded")).toBe("false");
  });

  test("keeps a native aria-controls, and controls wins when both are set", () => {
    const { getByRole } = render(
      <div>
        <DisclosureChevron aria-controls="panel-a">Native</DisclosureChevron>
        <DisclosureChevron aria-controls="panel-a" controls="panel-b">
          Both
        </DisclosureChevron>
      </div>,
    );
    expect(getByRole("button", { name: "Native" }).getAttribute("aria-controls")).toBe("panel-a");
    expect(getByRole("button", { name: "Both" }).getAttribute("aria-controls")).toBe("panel-b");
  });
});
