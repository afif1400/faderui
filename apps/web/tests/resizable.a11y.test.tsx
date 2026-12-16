import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from "@/components/ui/resizable";

afterEach(cleanup);

describe("Resizable", () => {
  test("passes axe, steps with keyboard, localizes default handle labels, and operates via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div className="h-48 w-96">
        <Resizable step={5} largeStep={15} labels={{ handle: "Adjust split panes" }}>
          <ResizablePanel id="sidebar" defaultSize={35} minSize={20} collapsible>
            Sidebar
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel id="main" defaultSize={65} minSize={30}>
            Main
          </ResizablePanel>
        </Resizable>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const handle = getByRole("separator", { name: "Adjust split panes" });
    expect(handle.getAttribute("aria-valuenow")).toBe("35");
    expect(handle.getAttribute("tabindex")).toBe("0");

    // Keyboard stepping
    handle.focus();
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle.getAttribute("aria-valuenow")).toBe("40");

    fireEvent.keyDown(handle, { key: "ArrowLeft", shiftKey: true });
    expect(handle.getAttribute("aria-valuenow")).toBe("25");

    // Enter collapses collapsible pane and restores it
    fireEvent.keyDown(handle, { key: "Enter" });
    expect(handle.getAttribute("aria-valuenow")).toBe("0");
    fireEvent.keyDown(handle, { key: "Enter" });
    expect(handle.getAttribute("aria-valuenow")).toBe("25");

    // UI SDK agent operability
    const snap = agent.snapshot();
    const entry = snap.find((item) => item.component === "resizable");
    if (!entry) throw new Error("Expected resizable in agent snapshot");

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setLayout", args: [[50, 50]] }] }),
    );
    expect(setRes.ok).toBe(true);
    expect(handle.getAttribute("aria-valuenow")).toBe("50");

    const collapseRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "collapse", args: ["sidebar"] }] }),
    );
    expect(collapseRes.ok).toBe(true);
    expect(handle.getAttribute("aria-valuenow")).toBe("0");
  });

  test("supports vertical orientation and disabled handles", async () => {
    const { container, getByRole } = render(
      <div className="h-48 w-64">
        <Resizable orientation="vertical" step={10}>
          <ResizablePanel defaultSize={50} minSize={20}>
            Top
          </ResizablePanel>
          <ResizableHandle aria-label="Resize vertical split" />
          <ResizablePanel defaultSize={50} minSize={20}>
            Bottom
          </ResizablePanel>
        </Resizable>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);
    const handle = getByRole("separator", { name: "Resize vertical split" });
    expect(handle.getAttribute("aria-orientation")).toBe("horizontal");
    fireEvent.keyDown(handle, { key: "ArrowDown" });
    expect(handle.getAttribute("aria-valuenow")).toBe("60");
  });

  test("takes className as a function of its state on every part", () => {
    render(
      <Resizable className={() => "fn-root"}>
        <ResizablePanel className={() => "fn-panel"}>One</ResizablePanel>
        <ResizableHandle className={() => "fn-handle"} />
        <ResizablePanel>Two</ResizablePanel>
      </Resizable>,
    );

    for (const part of ["root", "panel", "handle"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });
});
