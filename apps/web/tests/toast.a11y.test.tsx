import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  createToaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@/components/ui/toast";

afterEach(cleanup);

describe("Toast", () => {
  test("passes axe, shows notifications on action, pauses via agent, and dismisses cleanly", async () => {
    const agent = createAgent();

    function Demo() {
      const [toaster] = useState(() => createToaster());
      useEffect(() => () => toaster.dismiss(), [toaster]);
      return (
        <div>
          <Button
            onClick={() =>
              toaster.success("Saved tokens", {
                description: "Updated theme variables.",
                duration: Number.POSITIVE_INFINITY,
              })
            }
          >
            Trigger toast
          </Button>
          <ToastRegion toaster={toaster} />
        </div>
      );
    }

    const { container, getByRole, getByText, queryByText } = render(<Demo />);
    expect((await axe(container)).violations).toEqual([]);

    const triggerRes = await act(() =>
      agent.act({ steps: [{ ref: "Trigger toast", action: "press" }] }),
    );
    expect(triggerRes.ok).toBe(true);
    expect(getByText("Saved tokens")).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);

    const regionEntry = agent.snapshot().find((item) => item.component === "toast");
    if (!regionEntry) throw new Error("Expected toast in agent snapshot");

    const pauseRes = await act(() =>
      agent.act({ steps: [{ ref: regionEntry.ref, action: "pause", args: [true] }] }),
    );
    expect(pauseRes.ok).toBe(true);

    fireEvent.click(getByRole("button", { name: "Dismiss notification" }));
    expect(queryByText("Saved tokens")).toBeNull();
  });

  test("takes className as a function of its state on every part", () => {
    const toaster = createToaster();
    render(
      <ToastRegion toaster={toaster} className={(state) => `fn-region-${state.side}`}>
        {() => (
          <Toast className={(state) => `fn-toast-${state.type}`}>
            <ToastTitle className={() => "fn-title"} />
            <ToastDescription className={() => "fn-description"} />
            <ToastAction className={() => "fn-action"} />
            <ToastClose className={() => "fn-close"} />
          </Toast>
        )}
      </ToastRegion>,
    );
    act(() => {
      toaster.success("Saved", { description: "All good.", action: { label: "Undo" } });
    });
    expect(document.querySelector(".fn-region-bottom")?.className).toContain("fixed");
    expect(document.querySelector(".fn-toast-success")?.className).toContain("rounded-2xl");
    expect(document.querySelector(".fn-title")?.className).toContain("font-medium");
    expect(document.querySelector(".fn-description")?.className).toContain("text-xs");
    expect(document.querySelector(".fn-action")?.className).toContain("rounded-full");
    expect(document.querySelector(".fn-close")?.className).toContain("rounded-full");
    act(() => toaster.dismiss());
  });

  test("shows the cancel button, runs onCancel, and dismisses", async () => {
    const toaster = createToaster();
    let canceled = 0;
    const { getByRole, queryByText } = render(<ToastRegion toaster={toaster} />);
    act(() => {
      toaster("Message archived", {
        duration: Number.POSITIVE_INFINITY,
        cancel: {
          label: "Keep it",
          onCancel: () => {
            canceled += 1;
          },
        },
      });
    });
    expect(getByRole("button", { name: "Dismiss notification" })).toBeTruthy();
    await act(async () => {
      fireEvent.click(getByRole("button", { name: "Keep it" }));
    });
    expect(canceled).toBe(1);
    expect(queryByText("Message archived")).toBeNull();
  });

  test("places the region by side and align, at the bottom end by default", () => {
    const toaster = createToaster();
    const position = (element: Element | null) =>
      [...(element?.classList ?? [])].filter((name) =>
        /^(top|bottom|start|end|left|right)-/.test(name),
      );
    const region = () => document.querySelector('[data-slot="toast-region"]');
    const { rerender } = render(<ToastRegion toaster={toaster} />);
    expect(position(region())).toEqual(["bottom-4", "end-4"]);

    const sides = { top: "top-4", bottom: "bottom-4" } as const;
    const aligns = { start: "start-4", center: "left-1/2", end: "end-4" } as const;
    for (const side of ["top", "bottom"] as const) {
      for (const align of ["start", "center", "end"] as const) {
        rerender(<ToastRegion toaster={toaster} side={side} align={align} />);
        expect(position(region())).toEqual([sides[side], aligns[align]]);
      }
    }
  });

  test("keeps every toast in view by default, and collapses the stack with expanded={false}", async () => {
    const toaster = createToaster();
    const region = () => document.querySelector('[data-slot="toast-region"]') as HTMLElement;
    const { container, rerender, getByText } = render(<ToastRegion toaster={toaster} />);
    act(() => {
      toaster("First", { duration: Number.POSITIVE_INFINITY });
      toaster("Second", { duration: Number.POSITIVE_INFINITY });
    });
    const first = getByText("First").closest('[data-slot="toast"]') as HTMLElement;
    expect(region().hasAttribute("data-expanded")).toBe(true);
    expect(first.classList.contains("absolute")).toBe(false);

    rerender(<ToastRegion toaster={toaster} expanded={false} />);
    expect(region().hasAttribute("data-expanded")).toBe(false);
    expect(first.classList.contains("absolute")).toBe(true);
    expect((await axe(container)).violations).toEqual([]);

    fireEvent.pointerEnter(region(), { pointerType: "mouse" });
    expect(region().hasAttribute("data-expanded")).toBe(true);
    fireEvent.pointerLeave(region(), { pointerType: "mouse" });
    expect(region().hasAttribute("data-expanded")).toBe(false);
    act(() => toaster.dismiss());
  });
});
