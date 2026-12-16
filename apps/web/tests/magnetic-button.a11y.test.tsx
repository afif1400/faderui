import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { MagneticButton } from "@/components/micro/magnetic-button";

afterEach(cleanup);

describe("MagneticButton", () => {
  test("passes axe, activates via click and UI SDK agent, and refuses when disabled", async () => {
    const agent = createAgent();
    let clicks = 0;

    const { container, getByRole } = render(
      <div>
        <MagneticButton onClick={() => { clicks += 1; }}>Launch app</MagneticButton>
        <MagneticButton disabled>Locked launch</MagneticButton>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const btn = getByRole("button", { name: "Launch app" });
    fireEvent.click(btn);
    expect(clicks).toBe(1);

    const entry = agent
      .snapshot()
      .find((item) => item.component === "button" && item.label?.includes("Launch app"));
    if (!entry) throw new Error("Expected Launch app in agent snapshot");

    const res = await act(() => agent.act({ steps: [{ ref: entry.ref, action: "press" }] }));
    expect(res.ok).toBe(true);
    expect(clicks).toBe(2);

    const locked = agent
      .snapshot()
      .find((item) => item.component === "button" && item.label?.includes("Locked launch"));
    if (!locked) throw new Error("Expected Locked launch in agent snapshot");

    const refused = await act(() => agent.act({ steps: [{ ref: locked.ref, action: "press" }] }));
    expect(refused.ok).toBe(false);
  });

  test("takes className as a string or as a function of its state", () => {
    const { getByRole } = render(
      <div>
        <MagneticButton className="from-string">Plain</MagneticButton>
        <MagneticButton disabled className={(state) => `from-function-${state.disabled ? "disabled" : "enabled"}`}>
          Computed
        </MagneticButton>
      </div>,
    );

    const plain = getByRole("button", { name: "Plain" });
    expect(plain.classList.contains("from-string")).toBe(true);
    expect(plain.classList.contains("group/magnetic")).toBe(true);
    const computed = getByRole("button", { name: "Computed" });
    expect(computed.classList.contains("from-function-disabled")).toBe(true);
    expect(computed.classList.contains("group/magnetic")).toBe(true);
  });
});
