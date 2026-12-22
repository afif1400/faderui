import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { createCollapsibleController, ToolCallCard } from "@/components/ui/tool-call-card";

afterEach(cleanup);

describe("ToolCallCard", () => {
  test("passes axe, switches Args/Result tabs, handles errors, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const { container } = render(
      <div>
        <ToolCallCard
          defaultOpen
          toolName="get_component_docs"
          summary="switch"
          status="success"
          durationMs={42}
          args={{ slug: "switch" }}
          result={{ ok: true, slug: "switch" }}
        />
        <ToolCallCard
          defaultOpen
          defaultTab="result"
          toolName="deploy_site"
          status="error"
          error="Missing credentials"
        />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const scoped = within(container);
    expect(scoped.getByText("get_component_docs")).toBeTruthy();
    expect(scoped.getByText("Missing credentials")).toBeTruthy();

    const snap = agent.snapshot();
    const tabsEntry = snap.find((item) => item.component === "tabs");
    if (!tabsEntry) throw new Error("Expected tabs entry in agent snapshot");

    const switchRes = await act(() =>
      agent.act({ steps: [{ ref: tabsEntry.ref, action: "select", args: ["result"] }] }),
    );
    expect(switchRes.ok).toBe(true);
    expect(container.textContent).toContain('"ok": true');

    const copyBtn = scoped.getAllByRole("button", { name: "Copy payload JSON" })[0];
    if (!copyBtn) throw new Error("Expected copy payload button");
    await act(async () => {
      fireEvent.click(copyBtn);
    });
    expect(scoped.getByRole("button", { name: "Copied" })).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);
  });

  test("takes className as a function of its state", () => {
    const { container } = render(
      <ToolCallCard
        toolName="read_file"
        defaultOpen
        className={(state) => (state.open ? "fn-open" : "fn-closed")}
      />,
    );
    expect(container.querySelector(".fn-open")?.className).toContain("rounded-xl");
  });

  test("names the row with the success label without showing it", () => {
    const { getByRole, getByText } = render(
      <ToolCallCard toolName="read_file" durationMs={12} labels={{ success: "Finished" }} />,
    );
    expect(getByRole("button", { name: /read_file.*Finished.*12ms/ })).toBeTruthy();
    expect(getByText("Finished").className).toBe("sr-only");
  });

  test("shows error in place of result for any status, and styles it only for the error status", () => {
    const { getByText, rerender } = render(
      <ToolCallCard
        toolName="read_file"
        defaultOpen
        defaultTab="result"
        result="RES"
        error="BOOM"
        status="success"
      />,
    );
    expect(getByText("BOOM").closest(".text-destructive")).toBeNull();
    rerender(
      <ToolCallCard
        toolName="read_file"
        defaultOpen
        defaultTab="result"
        result="RES"
        error="BOOM"
        status="error"
      />,
    );
    expect(getByText("BOOM").closest(".text-destructive")).toBeTruthy();
  });

  test("puts its own data-slot on the root, also with a custom element", () => {
    const { container, rerender } = render(<ToolCallCard toolName="read_file" className="mine" />);
    const root = () => container.querySelector('[data-slot="tool-call-card"]');
    expect(root()?.tagName).toBe("DIV");
    expect(root()?.className).toContain("mine");
    rerender(<ToolCallCard toolName="read_file" className="mine" render={<section />} />);
    expect(root()?.tagName).toBe("SECTION");
    expect(root()?.className).toContain("mine");
    rerender(
      <ToolCallCard
        toolName="read_file"
        defaultOpen
        render={(part, state) => <article {...part} data-open-state={String(state.open)} />}
      />,
    );
    expect(root()?.tagName).toBe("ARTICLE");
    expect(root()?.getAttribute("data-open-state")).toBe("false");
  });

  test("copies only a recorded payload, never the empty placeholder", async () => {
    const written: string[] = [];
    const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (text: string) => void written.push(text) },
    });
    try {
      const { getByRole } = render(<ToolCallCard toolName="read_file" defaultOpen result="RES" />);
      const copy = getByRole("button", { name: "Copy payload JSON" }) as HTMLButtonElement;
      expect(copy.disabled).toBe(true);
      fireEvent.click(copy);
      expect(written).toEqual([]);

      fireEvent.click(getByRole("tab", { name: "Result" }));
      expect(copy.disabled).toBe(false);
      await act(async () => {
        fireEvent.click(copy);
      });
      expect(written).toEqual(["RES"]);
    } finally {
      if (original) Object.defineProperty(navigator, "clipboard", original);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  test("says Copied only when the clipboard took the payload, and that the copy failed when it did not", async () => {
    const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    const setClipboard = (value: unknown) =>
      Object.defineProperty(navigator, "clipboard", { configurable: true, value });
    const { container, getByRole } = render(<ToolCallCard toolName="read_file" defaultOpen args="ARGS" />);
    const button = getByRole("button", { name: "Copy payload JSON" });
    const copy = () =>
      act(async () => {
        fireEvent.click(button);
      });
    const says = () => ({
      name: button.getAttribute("aria-label"),
      text: button.textContent,
      announced: container.querySelector("[aria-live]")?.textContent,
    });

    try {
      setClipboard({ writeText: () => Promise.reject(new Error("refused")) });
      await copy();
      expect(says()).toEqual({ name: "Copy failed", text: "Copy failed", announced: "Copy failed" });
      expect((await axe(container)).violations).toEqual([]);

      const written: string[] = [];
      setClipboard({ writeText: async (text: string) => void written.push(text) });
      await copy();
      expect(written).toEqual(["ARGS"]);
      expect(says()).toEqual({ name: "Copied", text: "Copied", announced: "" });

      // Outside a secure context there is no clipboard at all.
      setClipboard(undefined);
      await copy();
      expect(says()).toEqual({ name: "Copy failed", text: "Copy failed", announced: "Copy failed" });
    } finally {
      if (original) Object.defineProperty(navigator, "clipboard", original);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  test("opens from the controller it exports", () => {
    const controller = createCollapsibleController();
    const { getByRole } = render(<ToolCallCard toolName="read_file" controller={controller} />);
    act(() => void controller.open());
    expect(getByRole("button", { name: /read_file/ }).getAttribute("aria-expanded")).toBe("true");
  });
});
