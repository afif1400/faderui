import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ToolCallCard } from "@/components/ui/tool-call-card";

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
});
