import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerOutlet,
  DrawerShortcut,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";

afterEach(cleanup);

describe("Drawer", () => {
  test("passes axe while open, dismisses on Escape, and works via UI SDK agent", async () => {
    const agent = createAgent();

    const { getByRole, queryByRole } = render(
      <Drawer side="bottom" snapPoints={[0.45, 0.85]} defaultSnapPoint={0.45}>
        <DrawerTrigger>Open filters</DrawerTrigger>
        <DrawerBackdrop />
        <DrawerContent showCloseButton>
          <DrawerHandle />
          <DrawerHeader>
            <DrawerTitle>Filter presets</DrawerTitle>
            <DrawerDescription>Choose a motion curve and duration.</DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <DrawerClose>Cancel</DrawerClose>
            <DrawerClose variant="primary" value="apply">
              Apply
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>,
    );

    expect(queryByRole("dialog")).toBeNull();

    const snap = agent.snapshot();
    const entry = snap.find((item) => item.component === "drawer");
    if (!entry) throw new Error("Expected drawer in agent snapshot");

    const opened = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "open" }] }),
    );
    expect(opened.ok).toBe(true);

    const dialog = getByRole("dialog", { name: "Filter presets" });
    expect(dialog.getAttribute("data-side")).toBe("bottom");
    expect(getByRole("button", { name: "Resize drawer" })).toBeTruthy();
    expect((await axe(document.body)).violations).toEqual([]);

    fireEvent.keyDown(dialog, { key: "Escape" });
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

  test("takes className as a function of the state on every part", () => {
    render(
      <div>
        <Drawer defaultOpen snapPoints={[0.5, 1]}>
          <DrawerTrigger shortcut="mod+k" className={(state) => `fn-trigger-${state.open}`}>
            Filters <DrawerShortcut className={() => "fn-shortcut"} />
          </DrawerTrigger>
          <DrawerOutlet className={() => "fn-outlet"}>Page</DrawerOutlet>
          <DrawerBackdrop className={() => "fn-backdrop"} />
          <DrawerContent className={(state) => `fn-content-${state.side}`}>
            <DrawerHandle className={() => "fn-handle"} />
            <DrawerTitle className={() => "fn-title"}>Filters</DrawerTitle>
            <DrawerDescription className={() => "fn-description"}>Narrow the list.</DrawerDescription>
            <DrawerClose className={() => "fn-close"}>Done</DrawerClose>
          </DrawerContent>
        </Drawer>
      </div>,
    );

    const parts = ["trigger-true", "shortcut", "outlet", "backdrop", "content-bottom", "handle", "title", "description", "close"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });
});
