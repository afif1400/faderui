import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { LikeButton } from "@/components/micro/like-button";

afterEach(cleanup);

describe("LikeButton", () => {
  test("passes axe, toggles liked state and count, and supports UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <LikeButton count={42} aria-label="Favorite demo" />
        <LikeButton count={10} disabled aria-label="Disabled favorite" />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const btn = getByRole("button", { name: /Favorite demo/ });
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(btn.textContent).toContain("42");

    fireEvent.click(btn);
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(btn.textContent).toContain("43");

    const entry = agent
      .snapshot()
      .find((item) => item.component === "like-button" && item.label?.includes("Favorite demo"));
    if (!entry) throw new Error("Expected Favorite demo in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setLiked", args: [false] }] }),
    );
    expect(res.ok).toBe(true);
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(btn.textContent).toContain("42");

    const locked = agent
      .snapshot()
      .find((item) => item.component === "like-button" && item.label?.includes("Disabled favorite"));
    if (!locked) throw new Error("Expected Disabled favorite in agent snapshot");
    const refused = await act(() =>
      agent.act({ steps: [{ ref: locked.ref, action: "toggle" }] }),
    );
    expect(refused.ok).toBe(false);
  });

  test("syncs controlled liked state and count without double-incrementing", async () => {
    const { getByRole, rerender } = render(
      <LikeButton liked={true} count={42} aria-label="Controlled favorite" />,
    );
    const btn = getByRole("button", { name: /Controlled favorite/ });
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(btn.textContent).toContain("42");

    rerender(<LikeButton liked={false} count={41} aria-label="Controlled favorite" />);
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(btn.textContent).toContain("41");
  });
});
