import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Skeleton, SkeletonBlock, SkeletonCircle, SkeletonLine } from "@/components/ui/skeleton";

afterEach(cleanup);

function Profile({ loading }: { loading: boolean }) {
  return (
    <Skeleton
      loading={loading}
      label="Profile"
      placeholder={
        <div>
          <SkeletonCircle size={40} />
          <SkeletonLine width="60%" />
          <SkeletonBlock height={80} />
        </div>
      }
    >
      <a href="/ada">Ada Lovelace</a>
    </Skeleton>
  );
}

describe("Skeleton", () => {
  test("passes axe, is busy only while loading, and hands over to the content", async () => {
    const { container, getByRole, queryByRole, rerender } = render(<Profile loading />);
    const region = getByRole("group", { name: "Profile" });
    const content = region.querySelector('[data-slot="skeleton-content"]');
    const status = getByRole("status");

    expect((await axe(container)).violations).toEqual([]);
    expect(content?.getAttribute("aria-busy")).toBe("true");
    expect(content?.contains(status)).toBe(false);
    expect(status.textContent).toBe("Loading Profile");
    expect(queryByRole("link")).toBeNull();
    const shapes = container.querySelectorAll("[data-skeleton-shape]");
    expect(shapes.length).toBe(3);
    for (const shape of shapes) expect(shape.closest('[aria-hidden="true"]')).toBeTruthy();

    rerender(<Profile loading={false} />);
    expect(content?.getAttribute("aria-busy")).toBe("false");
    expect(status.textContent).toBe("Profile loaded");
    expect(getByRole("link", { name: "Ada Lovelace" })).toBeTruthy();
    await waitFor(() => expect(container.querySelectorAll("[data-skeleton-shape]").length).toBe(0));
    expect((await axe(container)).violations).toEqual([]);

    // Loading again takes the content away, so nothing stale stays focusable.
    rerender(<Profile loading />);
    expect(content?.getAttribute("aria-busy")).toBe("true");
    await waitFor(() => expect(container.querySelectorAll("a").length).toBe(0));
  });

  test("an agent reads whether the region is still loading", async () => {
    const agent = createAgent();
    const { rerender } = render(<Profile loading />);
    const read = () => agent.snapshot().filter((item) => item.component === "skeleton" && !item.offPage);

    expect(read()).toEqual([
      { ref: expect.any(String), component: "skeleton", label: "Profile", loading: true, actions: [] },
    ]);
    await act(async () => rerender(<Profile loading={false} />));
    expect(read()).toEqual([
      { ref: expect.any(String), component: "skeleton", label: "Profile", loading: false, actions: [] },
    ]);
  });

  test("the light stops under reduced motion by a rule that ships with the shapes", () => {
    const { container } = render(<SkeletonLine />);
    expect(container.querySelector(".faderui-skeleton-sheen")).toBeTruthy();
    const rules = Array.from(document.querySelectorAll("style"), (style) => style.textContent).join("");
    expect(rules).toMatch(/prefers-reduced-motion: reduce\)\{\.faderui-skeleton-sheen\{display:none/);
  });
});
