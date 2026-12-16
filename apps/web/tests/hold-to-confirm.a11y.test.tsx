import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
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

  test("disabling during a hold ends it, and the next hold starts fresh", async () => {
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => {
      event.preventDefault();
      errors.push(event.error);
    };
    window.addEventListener("error", onError);
    let confirmedCount = 0;
    let cancelledCount = 0;
    const button = (disabled: boolean) => (
      <HoldToConfirm
        durationMs={30}
        resetMs={0}
        disabled={disabled}
        onConfirm={() => {
          confirmedCount += 1;
        }}
        onCancel={() => {
          cancelledCount += 1;
        }}
      >
        Delete project
      </HoldToConfirm>
    );

    try {
      const { container, getByRole, rerender } = render(button(false));
      const btn = getByRole("button");
      const live = container.querySelector("[aria-live]");

      fireEvent.pointerDown(btn, { button: 0 });
      expect(live?.textContent).toBe("Keep holding to confirm");
      rerender(button(true));
      expect(btn.hasAttribute("data-holding")).toBe(false);
      expect(live?.textContent).toBe("");

      // Releasing now is not a cancel, and it must not throw.
      fireEvent.pointerUp(btn);
      expect(errors).toEqual([]);

      // Enabled again before the old hold would have ended: its timer is gone.
      rerender(button(false));
      expect(btn.hasAttribute("data-holding")).toBe(false);
      await act(() => new Promise((resolve) => setTimeout(resolve, 60)));
      expect([confirmedCount, cancelledCount]).toEqual([0, 0]);

      fireEvent.pointerDown(btn, { button: 0 });
      expect(btn.hasAttribute("data-holding")).toBe(true);
      await waitFor(() => expect(btn.hasAttribute("data-confirmed")).toBe(true));
      expect([confirmedCount, cancelledCount]).toEqual([1, 0]);
    } finally {
      window.removeEventListener("error", onError);
    }
  });
});
