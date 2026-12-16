import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion";

afterEach(cleanup);

describe("Accordion", () => {
  test("passes axe, supports single expand, arrow-key focus, and UI SDK agent actions", async () => {
    const agent = createAgent();

    const { container, getByRole, getByText, queryByText } = render(
      <Accordion defaultValue={["shipping"]}>
        <AccordionItem value="shipping">
          <AccordionHeader>
            <AccordionTrigger>Shipping options</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>
            <p>Standard and express shipping available.</p>
          </AccordionPanel>
        </AccordionItem>
        <AccordionItem value="returns">
          <AccordionHeader>
            <AccordionTrigger>Return policy</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>
            <p>Return unused items within 30 days.</p>
          </AccordionPanel>
        </AccordionItem>
        <AccordionItem value="locked" disabled>
          <AccordionHeader>
            <AccordionTrigger>Locked section</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>
            <p>Unavailable content.</p>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>,
    );

    expect((await axe(container)).violations).toEqual([]);
    expect(getByText("Standard and express shipping available.")).toBeTruthy();
    expect(queryByText("Return unused items within 30 days.")).toBeNull();

    const shippingBtn = getByRole("button", { name: "Shipping options" });
    const returnsBtn = getByRole("button", { name: "Return policy" });
    const lockedBtn = getByRole("button", { name: "Locked section" });

    // Arrow-key roving focus across triggers
    shippingBtn.focus();
    fireEvent.keyDown(shippingBtn, { key: "ArrowDown" });
    expect(document.activeElement).toBe(returnsBtn);
    fireEvent.keyDown(returnsBtn, { key: "End" });
    expect(document.activeElement).toBe(lockedBtn);
    fireEvent.keyDown(lockedBtn, { key: "Home" });
    expect(document.activeElement).toBe(shippingBtn);

    // Clicking another item in single mode switches open item
    fireEvent.click(returnsBtn);
    expect(returnsBtn.getAttribute("aria-expanded")).toBe("true");
    expect(shippingBtn.getAttribute("aria-expanded")).toBe("false");
    expect(getByText("Return unused items within 30 days.")).toBeTruthy();

    // Disabled trigger stays focusable and refuses to open
    expect(lockedBtn.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(lockedBtn);
    expect(lockedBtn.getAttribute("aria-expanded")).toBe("false");

    // UI SDK agent operability
    const snap = agent.snapshot();
    const entry = snap.find((item) => item.component === "accordion");
    if (!entry) throw new Error("Expected accordion in agent snapshot");

    const openRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "open", args: ["shipping"] }] }),
    );
    expect(openRes.ok).toBe(true);
    expect(shippingBtn.getAttribute("aria-expanded")).toBe("true");
    expect(returnsBtn.getAttribute("aria-expanded")).toBe("false");
  });

  test("supports multiple expansion and cancelable changes", async () => {
    let cancelNext = false;

    const { container, getByRole } = render(
      <Accordion
        multiple
        defaultValue={["one"]}
        onValueChange={(_value, details) => {
          if (cancelNext) details.cancel();
        }}
      >
        <AccordionItem value="one">
          <AccordionHeader>
            <AccordionTrigger>First</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>First body</AccordionPanel>
        </AccordionItem>
        <AccordionItem value="two">
          <AccordionHeader>
            <AccordionTrigger>Second</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>Second body</AccordionPanel>
        </AccordionItem>
      </Accordion>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const first = getByRole("button", { name: "First" });
    const second = getByRole("button", { name: "Second" });

    fireEvent.click(second);
    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(second.getAttribute("aria-expanded")).toBe("true");

    cancelNext = true;
    fireEvent.click(first);
    expect(first.getAttribute("aria-expanded")).toBe("true");
  });

  test("passes a function className to every part", () => {
    render(
      <Accordion defaultValue={["a"]} className={() => "fn-root"}>
        <AccordionItem value="a" className={() => "fn-item"}>
          <AccordionHeader className={() => "fn-header"}>
            <AccordionTrigger className={(state) => (state.open ? "fn-trigger" : undefined)}>One</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel className={() => "fn-panel"}>Body</AccordionPanel>
        </AccordionItem>
      </Accordion>,
    );

    const parts = ["root", "item", "header", "trigger", "panel"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });
});
