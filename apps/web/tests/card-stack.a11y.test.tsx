import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { CardStack, type CardStackChoice, type CardStackItem, type CardStackProps } from "@/components/ui/card-stack";

afterEach(cleanup);

const CARDS: CardStackItem[] = ["Alfama loft", "Cedofeita studio", "Graça flat"].map((label) => ({
  id: label.toLowerCase().replace(/\W+/g, "-"),
  label,
  content: <p>{label}</p>,
}));

function Homes(props: Partial<CardStackProps>) {
  return <CardStack label="Homes" cards={CARDS} choices={{ left: "Skip", right: "Keep" }} {...props} />;
}

const topCard = (stack: HTMLElement) => stack.querySelector('[role="group"][aria-label]:not([inert])') as HTMLElement | null;

/** Lets React render outside act(), while the bridge waits for the stack to move. */
async function live(run: () => Promise<void>) {
  const scope = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  scope.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    await run();
  } finally {
    scope.IS_REACT_ACT_ENVIRONMENT = true;
  }
}

describe("CardStack", () => {
  test("passes axe; only the top card is reachable; buttons choose, undo and reach the end", async () => {
    const decided: [string, CardStackChoice][] = [];
    const { container, getByRole, queryByRole } = render(<Homes onDecide={(card, choice) => decided.push([card.label, choice])} />);
    const stack = getByRole("group", { name: "Homes" });
    expect(stack.getAttribute("aria-roledescription")).toBe("card stack");
    expect(stack.tabIndex).toBe(0);
    expect(topCard(stack)?.getAttribute("aria-label")).toBe("Alfama loft");
    expect(stack.querySelectorAll('[role="group"][aria-label][inert]').length).toBe(2);
    expect((await axe(container)).violations).toEqual([]);

    fireEvent.click(getByRole("button", { name: "Keep" }));
    expect(topCard(stack)?.getAttribute("aria-label")).toBe("Cedofeita studio");
    expect(getByRole("status").textContent).toBe("Keep: Alfama loft. Cedofeita studio, 2 of 3");
    fireEvent.click(getByRole("button", { name: "Skip" }));
    fireEvent.click(getByRole("button", { name: "Undo" }));
    expect(topCard(stack)?.getAttribute("aria-label")).toBe("Cedofeita studio");
    expect(getByRole("status").textContent).toBe("Back to Cedofeita studio.");
    fireEvent.click(getByRole("button", { name: "Skip" }));
    const keep = getByRole("button", { name: "Keep" });
    keep.focus();
    fireEvent.click(keep);
    expect(stack.hasAttribute("data-ended")).toBe(true);
    // The pressed button is gone; focus lands on Undo rather than the page.
    expect(document.activeElement).toBe(getByRole("button", { name: "Undo" }));
    expect(topCard(stack)).toBe(null);
    expect(stack.textContent).toContain("No cards left");
    expect(getByRole("status").textContent).toContain("No cards left.");
    // Nothing to choose at the end; undo is still there.
    expect(queryByRole("button", { name: "Keep" })).toBe(null);
    expect(getByRole("button", { name: "Undo" })).toBeTruthy();
    expect(decided).toEqual([
      ["Alfama loft", "right"],
      ["Cedofeita studio", "left"],
      ["Cedofeita studio", "left"],
      ["Graça flat", "right"],
    ]);
    expect((await axe(container)).violations).toEqual([]);
  });

  test("the keys choose, go on and go back, and undo is hidden at the first card", () => {
    const { getByRole, queryByRole, rerender } = render(<Homes />);
    const stack = getByRole("group", { name: "Homes" });
    expect(queryByRole("button", { name: "Undo" })).toBe(null);
    fireEvent.keyDown(stack, { key: "ArrowRight" });
    expect(stack.getAttribute("data-index")).toBe("1");
    fireEvent.keyDown(stack, { key: "ArrowLeft" });
    expect(stack.getAttribute("data-index")).toBe("2");
    fireEvent.keyDown(stack, { key: "Backspace" });
    expect(stack.getAttribute("data-index")).toBe("1");

    // Without choices: Right goes on, Left goes back.
    rerender(<CardStack key="plain" label="Homes" cards={CARDS} />);
    const plain = getByRole("group", { name: "Homes" });
    fireEvent.keyDown(plain, { key: "ArrowRight" });
    expect(plain.getAttribute("data-index")).toBe("1");
    fireEvent.keyDown(plain, { key: "ArrowLeft" });
    expect(plain.getAttribute("data-index")).toBe("0");
    fireEvent.click(getByRole("button", { name: "Next card" }));
    expect(plain.getAttribute("data-index")).toBe("1");
    expect(getByRole("button", { name: "Back" })).toBeTruthy();
  });

  test("a refused or held move changes nothing and records no choice", () => {
    const decided: string[] = [];
    const { getByRole, rerender } = render(
      <Homes onIndexChange={(_, details) => details.cancel()} onDecide={(card) => decided.push(card.label)} />,
    );
    fireEvent.click(getByRole("button", { name: "Keep" }));
    expect(getByRole("group", { name: "Homes" }).getAttribute("data-index")).toBe("0");
    rerender(<Homes key="held" index={0} onDecide={(card) => decided.push(card.label)} />);
    fireEvent.click(getByRole("button", { name: "Keep" }));
    expect(getByRole("group", { name: "Homes" }).getAttribute("data-index")).toBe("0");
    expect(decided).toEqual([]);
    expect(getByRole("status").textContent).toBe("");
  });

  test("starting over forgets the choices made on the cards that are back", async () => {
    function Restart() {
      const [index, setIndex] = useState(0);
      return (
        <>
          <Homes index={index} onIndexChange={setIndex} />
          <button type="button" onClick={() => setIndex(0)}>
            Start over
          </button>
        </>
      );
    }
    const agent = createAgent();
    const { getByRole } = render(<Restart />);
    const decisions = () => agent.snapshot().find((item) => item.component === "card-stack" && !item.offPage)?.decisions;
    fireEvent.click(getByRole("button", { name: "Keep" }));
    fireEvent.click(getByRole("button", { name: "Skip" }));
    expect(decisions()).toHaveLength(2);
    fireEvent.click(getByRole("button", { name: "Start over" }));
    expect(decisions()).toEqual([]);
  });

  test("an agent reads the stack and goes on, decides and goes back", () =>
    live(async () => {
      function Held() {
        const [index, setIndex] = useState(0);
        return <Homes index={index} onIndexChange={setIndex} />;
      }
      const agent = createAgent();
      const { getByRole } = render(<Held />);
      const stack = getByRole("group", { name: "Homes" });
      const read = () => agent.snapshot().find((item) => item.component === "card-stack" && !item.offPage);

      expect(read() as unknown).toEqual({
        ref: expect.any(String),
        component: "card-stack",
        label: "Homes",
        index: 0,
        total: 3,
        current: "Alfama loft",
        choices: ["Skip", "Keep"],
        decisions: [],
        actions: ["next", "back", "decide"],
      });

      const kept = await agent.act({ steps: [{ ref: "Homes", action: "decide", args: ["Keep"] }] });
      expect(kept.ok).toBe(true);
      await waitFor(() => expect(topCard(stack)?.getAttribute("aria-label")).toBe("Cedofeita studio"));
      await waitFor(() =>
        expect(read()).toMatchObject({ index: 1, current: "Cedofeita studio", decisions: [{ card: "Alfama loft", choice: "Keep" }] }),
      );

      const next = await agent.act({ steps: [{ ref: "Homes", action: "next" }] });
      expect(next.ok).toBe(false);
      const wrong = await agent.act({ steps: [{ ref: "Homes", action: "decide", args: ["Maybe"] }] });
      expect(wrong.ok).toBe(false);

      const back = await agent.act({ steps: [{ ref: "Homes", action: "back" }] });
      expect(back.ok).toBe(true);
      await waitFor(() => expect(read()).toMatchObject({ index: 0, current: "Alfama loft", decisions: [] }));
      const before = await agent.act({ steps: [{ ref: "Homes", action: "back" }] });
      expect(before.ok).toBe(false);
    }));

  test("an agent's move fails when the app holds the index and keeps it", () =>
    live(async () => {
      const agent = createAgent();
      const { getByRole } = render(<CardStack label="Held" cards={CARDS} index={0} />);
      const result = await agent.act({ steps: [{ ref: "Held", action: "next" }] });
      expect(result.ok).toBe(false);
      expect(result.error?.message ?? "").toContain("did not move");
      expect(getByRole("group", { name: "Held" }).getAttribute("data-index")).toBe("0");
    }));
});
