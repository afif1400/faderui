import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Tooltip,
  TooltipArrow,
  TooltipContent,
  TooltipProvider,
  TooltipShortcut,
  TooltipTrigger,
} from "@/components/ui/tooltip";

afterEach(cleanup);

describe("Tooltip", () => {
  test("passes axe while open, dismisses on Escape, and works via UI SDK agent", async () => {
    const agent = createAgent();

    const { getByRole } = render(
      <TooltipProvider delay={0} closeDelay={0}>
        <Tooltip shortcut="mod+d">
          <TooltipTrigger>Bookmark</TooltipTrigger>
          <TooltipContent>
            <TooltipArrow />
            Save to library
            <TooltipShortcut />
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );

    const trigger = getByRole("button", { name: "Bookmark" });
    const tooltip = document.querySelector('[data-slot="tooltip-content"]');
    expect(tooltip?.hasAttribute("data-closed")).toBe(true);

    const snap = agent.snapshot();
    const entry = snap.find((item) => item.component === "tooltip");
    if (!entry) throw new Error("Expected tooltip in agent snapshot");

    const opened = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "open" }] }),
    );
    expect(opened.ok).toBe(true);
    expect(tooltip?.hasAttribute("data-open")).toBe(true);
    expect(
      (await axe(document.body, { rules: { region: { enabled: false } } })).violations,
    ).toEqual([]);

    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(tooltip?.hasAttribute("data-closed")).toBe(true);

    const reopened = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "open" }] }),
    );
    expect(reopened.ok).toBe(true);
    expect(tooltip?.hasAttribute("data-open")).toBe(true);

    const closed = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "close" }] }),
    );
    expect(closed.ok).toBe(true);
    expect(tooltip?.hasAttribute("data-closed")).toBe(true);
  });
});
