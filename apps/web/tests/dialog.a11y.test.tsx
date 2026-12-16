import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogShortcut,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

afterEach(cleanup);

describe("Dialog", () => {
  test("passes axe when open and opens/closes cleanly via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, queryByRole } = render(
      <Dialog>
        <DialogTrigger>Share link</DialogTrigger>
        <DialogBackdrop />
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share prototype</DialogTitle>
            <DialogDescription>Copy the link to review motion.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose>Done</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );

    expect(queryByRole("dialog")).toBeNull();
    const snap = agent.snapshot();
    const dialogEntry = snap.find((item) => item.component === "dialog");
    if (!dialogEntry) throw new Error("Expected dialog in agent snapshot");

    const opened = await act(() =>
      agent.act({ steps: [{ ref: dialogEntry.ref, action: "open" }] }),
    );
    expect(opened.ok).toBe(true);
    expect(queryByRole("dialog", { name: "Share prototype" })).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);

    const closed = await act(() =>
      agent.act({ steps: [{ ref: dialogEntry.ref, action: "close" }] }),
    );
    expect(closed.ok).toBe(true);
    expect(queryByRole("dialog")).toBeNull();
  });

  test("takes className as a function of the state on every part", () => {
    render(
      <Dialog defaultOpen>
        <DialogTrigger shortcut="mod+k" className={(state) => `fn-trigger-${state.open}`}>
          Share <DialogShortcut className={() => "fn-shortcut"} />
        </DialogTrigger>
        <DialogBackdrop className={() => "fn-backdrop"} />
        <DialogContent className={(state) => `fn-content-${state.presentation}`}>
          <DialogTitle className={() => "fn-title"}>Share prototype</DialogTitle>
          <DialogDescription className={() => "fn-description"}>Copy the link.</DialogDescription>
          <DialogClose className={() => "fn-close"}>Done</DialogClose>
        </DialogContent>
      </Dialog>,
    );

    const parts = ["trigger-true", "shortcut", "backdrop", "content-dialog", "title", "description", "close"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("styles a sheet for the bottom edge instead of centering it", () => {
    const { getByRole, rerender } = render(
      <Dialog key="dialog" defaultOpen>
        <DialogContent className="mine">
          <DialogTitle>Share prototype</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    const centered = getByRole("dialog").classList;
    expect(["mine", "inset-0", "m-auto"].filter((name) => !centered.contains(name))).toEqual([]);

    rerender(
      <Dialog key="sheet" defaultOpen presentation="sheet">
        <DialogContent className="mine">
          <DialogTitle>Share prototype</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    const sheet = document.querySelector('[data-slot="dialog-content"]')?.classList;
    expect(sheet?.contains("mine")).toBe(true);
    expect(sheet?.contains("rounded-t-2xl")).toBe(true);
    expect(["fixed", "inset-0", "m-auto"].filter((name) => sheet?.contains(name))).toEqual([]);
  });

  test("finishes a sheet's exit at once on Escape, and not on a press of Close", async () => {
    for (const [close, finished] of [["Escape", 1], ["press", 0]] as const) {
      const { getByRole, getByText, unmount } = render(
        <Dialog presentation="sheet">
          <DialogTrigger>Share link</DialogTrigger>
          <DialogBackdrop />
          <DialogContent>
            <DialogTitle>Share prototype</DialogTitle>
            <DialogClose>Done</DialogClose>
          </DialogContent>
        </Dialog>,
      );
      fireEvent.click(getByText("Share link"), { detail: 1 });
      // UI SDK loads its sheet code on the first open.
      const sheet = await waitFor(() => getByRole("dialog"));
      let finishes = 0;
      // happy-dom runs no animations, so stand in for the slide UI SDK starts as it closes.
      const exit = { finish: () => finishes++, finished: Promise.resolve(), effect: null };
      sheet.getAnimations = () => [exit as unknown as Animation];

      await act(async () => {
        if (close === "Escape") fireEvent.keyDown(sheet, { key: "Escape" });
        else fireEvent.click(getByText("Done"), { detail: 1 });
      });
      expect(finishes, close).toBe(finished);
      unmount();
    }
  });
});
