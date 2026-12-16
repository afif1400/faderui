import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogShortcut,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

afterEach(cleanup);

describe("AlertDialog", () => {
  test("passes axe while open, dismisses on Escape, and works via UI SDK agent", async () => {
    const agent = createAgent();

    const { getByRole, queryByRole } = render(
      <AlertDialog>
        <AlertDialogTrigger variant="destructive">Delete project</AlertDialogTrigger>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this project?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the project and its history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>Cancel</AlertDialogClose>
            <AlertDialogClose variant="destructive" value="confirm">
              Delete
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>,
    );

    expect(queryByRole("alertdialog")).toBeNull();

    const snap = agent.snapshot();
    const entry = snap.find((item) => item.component === "alert-dialog");
    if (!entry) throw new Error("Expected alert-dialog in agent snapshot");

    const opened = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "open" }] }),
    );
    expect(opened.ok).toBe(true);

    const dialog = getByRole("alertdialog", { name: "Delete this project?" });
    expect(dialog).toBeTruthy();
    expect((await axe(document.body)).violations).toEqual([]);

    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(queryByRole("alertdialog")).toBeNull();

    const reopened = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "open" }] }),
    );
    expect(reopened.ok).toBe(true);
    expect(queryByRole("alertdialog", { name: "Delete this project?" })).toBeTruthy();

    const closed = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "close" }] }),
    );
    expect(closed.ok).toBe(true);
    expect(queryByRole("alertdialog")).toBeNull();
  });

  test("passes a function className to every part", () => {
    render(
      <AlertDialog defaultOpen>
        <AlertDialogTrigger className={() => "fn-trigger"} shortcut="mod+d">
          Delete
          <AlertDialogShortcut className={() => "fn-shortcut"} />
        </AlertDialogTrigger>
        <AlertDialogBackdrop className={() => "fn-backdrop"} />
        <AlertDialogContent className={() => "fn-content"}>
          <AlertDialogTitle className={() => "fn-title"}>Delete it?</AlertDialogTitle>
          <AlertDialogDescription className={() => "fn-description"}>No undo.</AlertDialogDescription>
          <AlertDialogClose className={() => "fn-close"}>Cancel</AlertDialogClose>
        </AlertDialogContent>
      </AlertDialog>,
    );

    const parts = ["trigger", "shortcut", "backdrop", "content", "title", "description", "close"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });
});
