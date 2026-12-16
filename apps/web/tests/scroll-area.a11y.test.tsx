import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaScrollbar,
  ScrollAreaScrollToEnd,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@/components/ui/scroll-area";

afterEach(cleanup);

const SCROLL_EVENTS = Array.from({ length: 12 }, (_, idx) => `Event ${idx + 1}`);

describe("ScrollArea", () => {
  test("passes axe, hides decorative scrollbars from AT, and renders edge fades and localized jump button", async () => {
    const view = render(
      <ScrollArea fade="both" stickToEnd className="h-48 w-64">
        <ScrollAreaViewport role="region" aria-label="Activity log">
          <ScrollAreaContent>
            <ul>
              {SCROLL_EVENTS.map((event) => (
                <li key={event}>{event}</li>
              ))}
            </ul>
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar orientation="vertical">
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
        <ScrollAreaScrollbar orientation="horizontal">
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
        <ScrollAreaCorner />
        <ScrollAreaScrollToEnd labels={{ scrollToEnd: "Scroll to bottom" }} />
      </ScrollArea>,
    );

    await act(async () => {
      await Promise.resolve();
    });

    const { container, getByRole } = view;

    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("region", { name: "Activity log" })).toBeTruthy();

    const scrollbars = container.querySelectorAll('[data-slot="scroll-area-scrollbar"]');
    expect(scrollbars).toHaveLength(2);
    for (const bar of scrollbars) {
      expect(bar.getAttribute("aria-hidden")).toBe("true");
    }

    expect(container.querySelector('[data-slot="scroll-area-corner"]')?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector('[data-slot="scroll-area-fade-top"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="scroll-area-fade-bottom"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="scroll-area-fade-start"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="scroll-area-fade-end"]')).toBeTruthy();

    const jumpBtn = container.querySelector('[data-slot="scroll-area-scroll-to-end"]');
    expect(jumpBtn?.textContent).toContain("Scroll to bottom");
  });

  test("takes className as a function of its state on every part", () => {
    render(
      <ScrollArea type="always" className={() => "fn-root"}>
        <ScrollAreaViewport className={() => "fn-viewport"}>
          <ScrollAreaContent className={() => "fn-content"}>Log</ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar className={() => "fn-scrollbar"}>
          <ScrollAreaThumb className={() => "fn-thumb"} />
        </ScrollAreaScrollbar>
        <ScrollAreaCorner className={() => "fn-corner"} />
        <ScrollAreaScrollToEnd className={() => "fn-to-end"} />
      </ScrollArea>,
    );

    for (const part of ["root", "viewport", "content", "scrollbar", "thumb", "corner", "to-end"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });
});
