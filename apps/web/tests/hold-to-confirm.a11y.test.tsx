import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { HoldToConfirm } from "@/components/micro/hold-to-confirm";

afterEach(cleanup);

describe("HoldToConfirm", () => {
  test("passes axe, supports hold-and-cancel, confirms via UI SDK agent, and refuses when disabled", async () => {
    const agent = createAgent();
    let confirmedCount = 0;
    let cancelledCount = 0;

    const { container, getByRole } = render(
      <div>
        <HoldToConfirm
          durationMs={400}
          resetMs={0}
          onConfirm={() => {
            confirmedCount += 1;
          }}
          onCancel={() => {
            cancelledCount += 1;
          }}
        >
          Delete project
        </HoldToConfirm>
        <HoldToConfirm disabled>Locked delete</HoldToConfirm>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const btn = getByRole("button", { name: /Delete project/ });
    fireEvent.pointerDown(btn, { button: 0 });
    expect(btn.hasAttribute("data-holding")).toBe(true);

    fireEvent.pointerUp(btn);
    expect(btn.hasAttribute("data-holding")).toBe(false);
    expect(cancelledCount).toBe(1);
    expect(confirmedCount).toBe(0);

    fireEvent.keyDown(btn, { key: "Enter" });
    expect(btn.hasAttribute("data-holding")).toBe(true);
    fireEvent.keyUp(btn, { key: "Enter" });
    expect(btn.hasAttribute("data-holding")).toBe(false);
    expect(cancelledCount).toBe(2);

    const entry = agent
      .snapshot()
      .find((item) => item.component === "hold-to-confirm" && item.label?.includes("Delete project"));
    if (!entry) throw new Error("Expected Delete project in agent snapshot");

    const res = await act(() => agent.act({ steps: [{ ref: entry.ref, action: "confirm" }] }));
    expect(res.ok).toBe(true);
    expect(confirmedCount).toBe(1);
    expect(btn.hasAttribute("data-confirmed")).toBe(true);

    const locked = agent
      .snapshot()
      .find((item) => item.component === "hold-to-confirm" && item.label?.includes("Locked delete"));
    if (!locked) throw new Error("Expected Locked delete in agent snapshot");

    const refused = await act(() => agent.act({ steps: [{ ref: locked.ref, action: "confirm" }] }));
    expect(refused.ok).toBe(false);
  });
});
