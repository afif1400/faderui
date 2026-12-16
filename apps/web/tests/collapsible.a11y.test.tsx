import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

afterEach(cleanup);

describe("Collapsible", () => {
  test("passes axe, toggles open/closed, and operates via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole, getByText, queryByText } = render(
      <Collapsible>
        <CollapsibleTrigger>Order summary</CollapsibleTrigger>
        <CollapsiblePanel>
          <p>3 items ready to ship.</p>
        </CollapsiblePanel>
      </Collapsible>,
    );

    expect((await axe(container)).violations).toEqual([]);
    const trigger = getByRole("button", { name: "Order summary" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(queryByText("3 items ready to ship.")).toBeNull();

    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(getByText("3 items ready to ship.")).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);

    const snap = agent.snapshot();
    const entry = snap.find((item) => item.component === "collapsible");
    if (!entry) throw new Error("Expected collapsible in agent snapshot");

    const closeRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setOpen", args: [false] }] }),
    );
    expect(closeRes.ok).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  test("respects disabled, keepMounted, and cancelable onOpenChange", async () => {
    const { container, getByRole, getByText } = render(
      <div>
        <Collapsible disabled>
          <CollapsibleTrigger>Locked details</CollapsibleTrigger>
          <CollapsiblePanel>Hidden content</CollapsiblePanel>
        </Collapsible>
        <Collapsible
          onOpenChange={(_open, details) => {
            details.cancel();
          }}
        >
          <CollapsibleTrigger>Guarded details</CollapsibleTrigger>
          <CollapsiblePanel keepMounted>
            <p>Kept in DOM</p>
          </CollapsiblePanel>
        </Collapsible>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const locked = getByRole("button", { name: "Locked details" });
    expect(locked.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(locked);
    expect(locked.getAttribute("aria-expanded")).toBe("false");

    const guarded = getByRole("button", { name: "Guarded details" });
    expect(getByText("Kept in DOM")).toBeTruthy();
    fireEvent.click(guarded);
    expect(guarded.getAttribute("aria-expanded")).toBe("false");
  });

  test("passes a function className to every part", () => {
    render(
      <Collapsible defaultOpen className={() => "fn-root"}>
        <CollapsibleTrigger className={() => "fn-trigger"}>Summary</CollapsibleTrigger>
        <CollapsiblePanel className={() => "fn-panel"}>Body</CollapsiblePanel>
      </Collapsible>,
    );

    const parts = ["root", "trigger", "panel"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });
});
