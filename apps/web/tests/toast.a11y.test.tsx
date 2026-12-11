import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { createToaster, ToastRegion } from "@/components/ui/toast";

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
});
