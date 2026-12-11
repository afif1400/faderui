import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ReactionPill } from "@/components/micro/reaction-pill";

afterEach(cleanup);

describe("ReactionPill", () => {
  test("passes axe, toggles reacted state and count, and supports UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <ReactionPill emoji="🔥" label="Fire" count={12} />
        <ReactionPill emoji="🚀" label="Rocket" count={3} disabled />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const btn = getByRole("button", { name: /Fire/ });
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(btn.textContent).toContain("12");

    fireEvent.click(btn);
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(btn.textContent).toContain("13");

    const entry = agent
      .snapshot()
      .find((item) => item.component === "reaction-pill" && item.label?.includes("Fire"));
    if (!entry) throw new Error("Expected Fire reaction in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setReacted", args: [false] }] }),
    );
    expect(res.ok).toBe(true);
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(btn.textContent).toContain("12");

    const locked = agent
      .snapshot()
      .find((item) => item.component === "reaction-pill" && item.label?.includes("Rocket"));
    if (!locked) throw new Error("Expected Rocket reaction in agent snapshot");

    const refused = await act(() => agent.act({ steps: [{ ref: locked.ref, action: "toggle" }] }));
    expect(refused.ok).toBe(false);
  });

  test("syncs controlled reacted state without double-incrementing", () => {
    const { getByRole, rerender } = render(
      <ReactionPill emoji="✨" label="Sparkles" reacted={true} count={7} />,
    );
    const btn = getByRole("button", { name: /Sparkles/ });
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(btn.textContent).toContain("7");

    rerender(<ReactionPill emoji="✨" label="Sparkles" reacted={false} count={6} />);
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(btn.textContent).toContain("6");
  });
});
