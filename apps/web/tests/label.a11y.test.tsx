import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

afterEach(cleanup);

describe("Label", () => {
  test("names a standalone UI SDK switch, toggles it on click, and passes axe", async () => {
    const agent = createAgent();

    const { container, getByRole, getByText } = render(
      <div>
        <Label htmlFor="notifications-switch" required>
          Email notifications
        </Label>
        <Switch id="notifications-switch" />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const toggle = getByRole("switch", { name: /Email notifications/ });
    expect(toggle.getAttribute("aria-checked")).toBe("false");

    fireEvent.click(getByText("Email notifications"));
    expect(toggle.getAttribute("aria-checked")).toBe("true");

    const snap = agent.snapshot();
    const entry = snap.find((item) => item.component === "switch");
    if (!entry) throw new Error("Expected switch in agent snapshot");

    const result = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setChecked", args: [false] }] }),
    );
    expect(result.ok).toBe(true);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
  });

  test("takes className as a function of the state", () => {
    const { getByText } = render(
      <Label htmlFor="volume" className={() => "fn-label"}>
        Volume
      </Label>,
    );

    expect(getByText("Volume").classList.contains("fn-label")).toBe(true);
    expect(getByText("Volume").classList.contains("font-medium")).toBe(true);
  });
});
