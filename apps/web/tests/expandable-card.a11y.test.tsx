import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { ExpandableCard, type ExpandableCardProps } from "@/components/ui/expandable-card";

afterEach(cleanup);

function Trip(props: Partial<ExpandableCardProps>) {
  return (
    <div>
      <ExpandableCard title="Lisbon to Porto" summary="Friday 09:30" media={<svg />} {...props}>
        <p>Coach 4, seat 21</p>
        <button type="button">Add to calendar</button>
      </ExpandableCard>
      <button type="button">Next trip</button>
    </div>
  );
}

describe("ExpandableCard", () => {
  test("passes axe closed and open, as a heading with a button that says its state", async () => {
    const { container, getByRole, queryAllByText } = render(<Trip headingLevel={2} />);
    const trigger = getByRole("button", { name: "Lisbon to Porto", description: "Friday 09:30" });

    expect(getByRole("heading", { level: 2 }).contains(trigger)).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(queryAllByText("Coach 4, seat 21").length).toBe(0);
    expect((await axe(container)).violations).toEqual([]);

    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(queryAllByText("Coach 4, seat 21").length).toBe(1);
    expect(container.querySelector(`[id="${trigger.getAttribute("aria-controls")}"]`)?.textContent).toContain("Coach 4");
    expect((await axe(container)).violations).toEqual([]);
  });

  test("is a native button, and Escape inside the detail gives focus back to it", async () => {
    const { getByRole, queryAllByText } = render(<Trip />);
    const trigger = getByRole("button", { name: "Lisbon to Porto" });

    // A native button in the tab order, so the browser gives it Enter and Space.
    expect(trigger.tagName).toBe("BUTTON");
    expect(trigger.tabIndex).toBe(0);
    act(() => trigger.focus());
    fireEvent.click(trigger);
    expect(document.activeElement === trigger).toBe(true);

    // The detail comes after the button, so Tab goes into it.
    const inside = getByRole("button", { name: "Add to calendar" });
    expect(trigger.compareDocumentPosition(inside) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    act(() => inside.focus());
    fireEvent.keyDown(inside, { key: "Escape" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await waitFor(() => expect(document.activeElement === trigger).toBe(true));
    await waitFor(() => expect(queryAllByText("Coach 4, seat 21").length).toBe(0));
  });

  test("closes when focus or a press moves past it, unless it is not dismissible", () => {
    const { getByRole, rerender } = render(<Trip key="a" defaultOpen />);
    const expanded = () => getByRole("button", { name: "Lisbon to Porto" }).getAttribute("aria-expanded");

    act(() => getByRole("button", { name: "Add to calendar" }).focus());
    expect(expanded()).toBe("true");
    act(() => getByRole("button", { name: "Next trip" }).focus());
    // It never covers the control that has focus, and does not take focus back.
    expect(document.activeElement?.textContent).toBe("Next trip");
    expect(expanded()).toBe("false");

    rerender(<Trip key="b" defaultOpen />);
    fireEvent.pointerDown(getByRole("button", { name: "Add to calendar" }));
    expect(expanded()).toBe("true");
    fireEvent.pointerDown(document.body);
    expect(expanded()).toBe("false");

    rerender(<Trip key="c" defaultOpen dismissible={false} />);
    fireEvent.pointerDown(document.body);
    act(() => getByRole("button", { name: "Next trip" }).focus());
    expect(expanded()).toBe("true");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(expanded()).toBe("false");
  });

  test("the app can hold the state, refuse a change, or disable the card",  () => {
    const asked: boolean[] = [];
    const { getByRole, rerender } = render(<Trip open={false} onOpenChange={(next) => asked.push(next)} />);
    const trigger = () => getByRole("button", { name: "Lisbon to Porto" });
    fireEvent.click(trigger());
    expect(asked).toEqual([true]);
    expect(trigger().getAttribute("aria-expanded")).toBe("false");

    rerender(<Trip key="refuse" onOpenChange={(_, details) => details.cancel()} />);
    fireEvent.click(trigger());
    expect(trigger().getAttribute("aria-expanded")).toBe("false");

    rerender(<Trip key="disabled" disabled />);
    fireEvent.click(trigger());
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(trigger().getAttribute("aria-disabled") ?? String(trigger().hasAttribute("disabled"))).toBe("true");
  });

  for (const controlled of [false, true]) {
    test(`an agent reads, opens and closes the card (${controlled ? "controlled" : "uncontrolled"})`, async () => {
      function Held() {
        const [open, setOpen] = useState(false);
        return <Trip open={open} onOpenChange={setOpen} />;
      }
      const agent = createAgent();
      const { getByRole, queryAllByText } = render(controlled ? <Held /> : <Trip />);
      const trigger = getByRole("button", { name: "Lisbon to Porto" });
      const read = () => agent.snapshot().filter((item) => item.component === "collapsible" && !item.offPage);

      expect(read()).toEqual([
        {
          ref: expect.any(String),
          component: "collapsible",
          label: "Lisbon to Porto",
          open: false,
          actions: ["setOpen", "press"],
        },
      ]);

      const scope = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
      scope.IS_REACT_ACT_ENVIRONMENT = false;
      try {
        const opened = await agent.act({ steps: [{ ref: read()[0].ref, action: "setOpen", args: [true] }] });
        expect(opened.ok).toBe(true);
        expect(trigger.getAttribute("aria-expanded")).toBe("true");
        await waitFor(() => expect(queryAllByText("Coach 4, seat 21").length).toBe(1));
        expect(read()[0]).toMatchObject({ label: "Lisbon to Porto", open: true });

        const closed = await agent.act({ steps: [{ ref: read()[0].ref, action: "setOpen", args: [false] }] });
        expect(closed.ok).toBe(true);
        expect(trigger.getAttribute("aria-expanded")).toBe("false");
        await waitFor(() => expect(queryAllByText("Coach 4, seat 21").length).toBe(0));
        expect(read()[0]).toMatchObject({ open: false });
      } finally {
        scope.IS_REACT_ACT_ENVIRONMENT = true;
      }
    });
  }
});
