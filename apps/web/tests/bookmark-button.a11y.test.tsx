import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { BookmarkButton } from "@/components/micro/bookmark-button";

afterEach(cleanup);

describe("BookmarkButton", () => {
  test("passes axe, toggles bookmarked state, and supports UI SDK agent actions", async () => {
    const agent = createAgent();
    const changes: boolean[] = [];

    const { container, getByRole } = render(
      <div>
        <BookmarkButton onBookmarkedChange={(next) => changes.push(next)}>Save article</BookmarkButton>
        <BookmarkButton disabled>Locked bookmark</BookmarkButton>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const btn = getByRole("button", { name: /Save article/ });
    expect(btn.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(btn);
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(btn.hasAttribute("data-bookmarked")).toBe(true);

    const entry = agent
      .snapshot()
      .find((item) => item.component === "bookmark-button" && item.label?.includes("Save article"));
    if (!entry) throw new Error("Expected Save article in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setBookmarked", args: [false] }] }),
    );
    expect(res.ok).toBe(true);
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(changes).toEqual([true, false]);

    const locked = agent
      .snapshot()
      .find((item) => item.component === "bookmark-button" && item.label?.includes("Locked bookmark"));
    if (!locked) throw new Error("Expected Locked bookmark in agent snapshot");

    const refused = await act(() => agent.act({ steps: [{ ref: locked.ref, action: "toggle" }] }));
    expect(refused.ok).toBe(false);
  });

  test("syncs controlled bookmarked state", () => {
    const { getByRole, rerender } = render(
      <BookmarkButton bookmarked={true} aria-label="Controlled bookmark" />,
    );
    const btn = getByRole("button", { name: /Controlled bookmark/ });
    expect(btn.getAttribute("aria-pressed")).toBe("true");

    rerender(<BookmarkButton bookmarked={false} aria-label="Controlled bookmark" />);
    expect(btn.getAttribute("aria-pressed")).toBe("false");
  });
});
