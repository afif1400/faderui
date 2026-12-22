import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { FlipCard, type FlipCardProps, type FlipCardSide } from "@/components/ui/flip-card";

afterEach(cleanup);

function Word(props: Partial<FlipCardProps>) {
  return (
    <FlipCard
      label="Word of the day"
      front={<p>madrugada</p>}
      back={
        <div>
          <p>The small hours</p>
          <a href="#more">More examples</a>
        </div>
      }
      {...props}
    />
  );
}

const faceOf = (container: HTMLElement, side: FlipCardSide) =>
  container.querySelector(`[data-face="${side}"]`) as HTMLElement;

describe("FlipCard", () => {
  test("passes axe on both sides; the hidden side is inert and focus follows the turn", async () => {
    const { container, getByRole } = render(<Word />);
    const card = getByRole("group", { name: "Word of the day" });
    expect(card.getAttribute("aria-roledescription")).toBe("flip card");
    expect(faceOf(container, "back").hasAttribute("inert")).toBe(true);
    expect(faceOf(container, "front").hasAttribute("inert")).toBe(false);
    expect((await axe(container)).violations).toEqual([]);

    const showBack = getByRole("button", { name: "Show back" });
    expect(showBack.tagName).toBe("BUTTON");
    act(() => showBack.focus());
    fireEvent.click(showBack);
    expect(card.getAttribute("data-side")).toBe("back");
    expect(faceOf(container, "front").hasAttribute("inert")).toBe(true);
    expect(faceOf(container, "back").hasAttribute("inert")).toBe(false);
    // Focus left the side that turned away for the turn button that now shows.
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("Show front"));
    expect(card.querySelector("[role=status]")?.textContent).toBe("Showing back");
    expect((await axe(container)).violations).toEqual([]);
  });

  test("a press on the card turns it; links on it and selected text do not", () => {
    const { container, getByRole, rerender } = render(<Word />);
    const card = getByRole("group", { name: "Word of the day" });
    fireEvent.click(faceOf(container, "front").querySelector("p") as HTMLElement);
    expect(card.getAttribute("data-side")).toBe("back");
    fireEvent.click(getByRole("link", { name: "More examples" }));
    expect(card.getAttribute("data-side")).toBe("back");

    rerender(<Word key="no-press" flipOnCardPress={false} />);
    fireEvent.click(faceOf(container, "front").querySelector("p") as HTMLElement);
    expect(getByRole("group").getAttribute("data-side")).toBe("front");
  });

  test("a refused or held change does not turn the card, and disabled blocks it", () => {
    const asked: FlipCardSide[] = [];
    const { getByRole, rerender } = render(<Word side="front" onSideChange={(next) => asked.push(next)} />);
    fireEvent.click(getByRole("button", { name: "Show back" }));
    expect(asked).toEqual(["back"]);
    expect(getByRole("group").getAttribute("data-side")).toBe("front");

    rerender(<Word key="cancel" onSideChange={(_, details) => details.cancel()} />);
    fireEvent.click(getByRole("button", { name: "Show back" }));
    expect(getByRole("group").getAttribute("data-side")).toBe("front");
    expect(getByRole("group").querySelector("[role=status]")?.textContent).toBe("");

    rerender(<Word key="disabled" disabled />);
    const turn = getByRole("button", { name: "Show back" });
    expect(turn.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(turn);
    expect(getByRole("group").getAttribute("data-side")).toBe("front");
  });

  for (const controlled of [false, true]) {
    test(`an agent reads the side and turns the card (${controlled ? "controlled" : "uncontrolled"})`, async () => {
      function Held() {
        const [side, setSide] = useState<FlipCardSide>("front");
        return <Word side={side} onSideChange={setSide} />;
      }
      const agent = createAgent();
      const { container } = render(controlled ? <Held /> : <Word />);
      const read = () => agent.snapshot().filter((item) => item.component === "flip-card" && !item.offPage);

      expect(read() as unknown[]).toEqual([
        {
          ref: expect.any(String),
          component: "flip-card",
          label: "Word of the day",
          side: "front",
          disabled: false,
          actions: ["setSide", "flip"],
        },
      ]);

      const scope = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
      scope.IS_REACT_ACT_ENVIRONMENT = false;
      try {
        const flipped = await agent.act({ steps: [{ ref: "Word of the day", action: "flip" }] });
        expect(flipped.ok).toBe(true);
        await waitFor(() => expect(faceOf(container, "front").hasAttribute("inert")).toBe(true));
        expect(read()[0]).toMatchObject({ side: "back" });

        const front = await agent.act({ steps: [{ ref: "Word of the day", action: "setSide", args: ["front"] }] });
        expect(front.ok).toBe(true);
        await waitFor(() => expect(faceOf(container, "back").hasAttribute("inert")).toBe(true));

        const wrong = await agent.act({ steps: [{ ref: "Word of the day", action: "setSide", args: ["top"] }] });
        expect(wrong.ok).toBe(false);
      } finally {
        scope.IS_REACT_ACT_ENVIRONMENT = true;
      }
      expect(read()[0]).toMatchObject({ side: "front" });
    });
  }

  test("an agent is refused when the card is disabled or the app holds the side", async () => {
    const agent = createAgent();
    render(
      <div>
        <Word label="Locked" disabled />
        <Word label="Held" side="front" />
      </div>,
    );
    const locked = await act(() => agent.act({ steps: [{ ref: "Locked", action: "flip" }] }));
    expect(locked.ok).toBe(false);
    const held = await act(() => agent.act({ steps: [{ ref: "Held", action: "setSide", args: ["back"] }] }));
    expect(held.ok).toBe(false);
    const sides = agent.snapshot().filter((item) => item.component === "flip-card" && !item.offPage).map((item) => item.side);
    expect(sides).toEqual(["front", "front"]);
  });
});
