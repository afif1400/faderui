import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverFooter,
  PopoverHeader,
  PopoverShortcut,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";

afterEach(cleanup);

describe("Popover", () => {
  test("passes axe while open, dismisses on Escape, and works via UI SDK agent", async () => {
    const agent = createAgent();

    const { getByRole, queryByRole } = render(
      <Popover>
        <PopoverTrigger>Share</PopoverTrigger>
        <PopoverContent showCloseButton>
          <PopoverArrow />
          <PopoverHeader>
            <PopoverTitle>Share document</PopoverTitle>
            <PopoverDescription>Anyone with the link can view it.</PopoverDescription>
          </PopoverHeader>
          <PopoverFooter>
            <PopoverClose variant="primary">Done</PopoverClose>
          </PopoverFooter>
        </PopoverContent>
      </Popover>,
    );

    expect(queryByRole("dialog")).toBeNull();

    const snap = agent.snapshot();
    const entry = snap.find((item) => item.component === "popover");
    if (!entry) throw new Error("Expected popover in agent snapshot");

    const opened = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "open" }] }),
    );
    expect(opened.ok).toBe(true);

    const panel = getByRole("dialog", { name: "Share document" });
    expect(panel).toBeTruthy();
    expect((await axe(document.body)).violations).toEqual([]);

    fireEvent.keyDown(panel, { key: "Escape" });
    expect(queryByRole("dialog")).toBeNull();

    const reopened = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "open" }] }),
    );
    expect(reopened.ok).toBe(true);

    const closed = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "close" }] }),
    );
    expect(closed.ok).toBe(true);
    expect(queryByRole("dialog")).toBeNull();
  });

  test("takes className as a function of its state on every part", () => {
    render(
      <Popover defaultOpen>
        <PopoverTrigger shortcut="mod+i" className={() => "fn-trigger"}>
          Share <PopoverShortcut className={() => "fn-shortcut"} />
        </PopoverTrigger>
        <PopoverContent className={() => "fn-content"}>
          <PopoverArrow className={() => "fn-arrow"} />
          <PopoverTitle className={() => "fn-title"}>Share document</PopoverTitle>
          <PopoverDescription className={() => "fn-description"}>Anyone can view it.</PopoverDescription>
          <PopoverClose className={() => "fn-close"}>Done</PopoverClose>
        </PopoverContent>
      </Popover>,
    );

    for (const part of ["trigger", "content", "arrow", "title", "description", "close", "shortcut"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });
});
