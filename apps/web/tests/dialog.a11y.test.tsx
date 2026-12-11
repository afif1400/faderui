import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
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
});
