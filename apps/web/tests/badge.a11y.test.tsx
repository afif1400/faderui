import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { Badge, type BadgeTone, type BadgeVariant } from "@/components/ui/badge";

afterEach(cleanup);

function Tags({ onAsk }: { onAsk?: (source: string) => void }) {
  const [tags, setTags] = useState(["Design", "Motion", "Sound"]);
  return (
    <div>
      {tags.map((tag) => (
        <Badge
          key={tag}
          removable
          onRemove={(details) => onAsk?.(details.source)}
          onRemoved={() => setTags((current) => current.filter((entry) => entry !== tag))}
        >
          {tag}
        </Badge>
      ))}
    </div>
  );
}

const labels = (root: HTMLElement) =>
  [...root.querySelectorAll("[data-slot=badge-label]")].map((el) => el.textContent);

describe("Badge", () => {
  test("passes axe in every tone and variant, with dot, count and remove button", async () => {
    const tones: BadgeTone[] = ["neutral", "info", "success", "warning", "destructive"];
    const variants: BadgeVariant[] = ["soft", "solid", "outline"];
    const { container, getByRole } = render(
      <div>
        {tones.flatMap((tone) =>
          variants.map((variant) => (
            <Badge key={`${tone}-${variant}`} tone={tone} variant={variant} dot count={3}>
              {`${tone} ${variant}`}
            </Badge>
          )),
        )}
        <Badge removable>Design</Badge>
        <Badge count={140}>Inbox</Badge>
      </div>,
    );
    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("button", { name: "Remove Design" })).toBeDefined();
    expect([...container.querySelectorAll(".sr-only")].at(-1)?.textContent).toBe("99+");
  });

  test("removing from the keyboard moves focus to the next badge, then the one before", async () => {
    const { container, getByRole } = render(<Tags />);
    const motion = getByRole("button", { name: "Remove Motion" });
    motion.focus();
    fireEvent.click(motion);
    expect(document.activeElement).toBe(getByRole("button", { name: "Remove Sound" }));
    await waitFor(() => expect(labels(container)).toEqual(["Design", "Sound"]));

    fireEvent.click(getByRole("button", { name: "Remove Sound" }));
    expect(document.activeElement).toBe(getByRole("button", { name: "Remove Design" }));
    await waitFor(() => expect(labels(container)).toEqual(["Design"]));
  });

  test("an agent reads label and count, removes a removable badge, and is refused on a fixed one", async () => {
    const agent = createAgent();
    const asked: string[] = [];
    const { container } = render(
      <div>
        <Badge tone="info" count={140}>
          Unread
        </Badge>
        <Tags onAsk={(source) => asked.push(source)} />
      </div>,
    );
    const badges = () => agent.snapshot().filter((entry) => entry.component === "badge" && !entry.offPage);
    expect(badges().map(({ label, count, removable }) => ({ label, count, removable }))).toEqual([
      { label: "Unread", count: 140, removable: false },
      { label: "Design", count: null, removable: true },
      { label: "Motion", count: null, removable: true },
      { label: "Sound", count: null, removable: true },
    ]);
    // Only a badge that can go offers its removal.
    expect(badges()[0]).toMatchObject({ tone: "info", actions: [] });
    expect(badges()[1]?.actions).toContain("remove");

    const removed = await act(() => agent.act({ steps: [{ ref: "Motion", action: "remove" }] }));
    expect(removed.ok).toBe(true);
    expect(asked).toEqual(["agent"]);
    await waitFor(() => expect(labels(container)).toEqual(["Unread", "Design", "Sound"]));
    expect(badges().map((entry) => entry.label)).toEqual(["Unread", "Design", "Sound"]);

    const refused = await act(() => agent.act({ steps: [{ ref: "Unread", action: "remove" }] }));
    expect(refused.error?.message).toContain("takes no remove now");
    expect(labels(container)).toContain("Unread");
  });

  test("the removal comes and goes with removable", () => {
    const agent = createAgent();
    const badges = () => agent.snapshot().filter((entry) => entry.component === "badge" && !entry.offPage);
    const { rerender } = render(<Badge count={2}>Draft</Badge>);
    expect(badges()).toMatchObject([{ label: "Draft", count: 2, removable: false, actions: [] }]);
    rerender(
      <Badge count={3} removable>
        Draft
      </Badge>,
    );
    expect(badges()).toMatchObject([{ label: "Draft", count: 3, removable: true }]);
    expect(badges()[0]?.actions).toContain("remove");
    rerender(<Badge count={3}>Draft</Badge>);
    expect(badges()).toMatchObject([{ label: "Draft", count: 3, removable: false, actions: [] }]);
  });

  test("the app can keep a badge", async () => {
    const agent = createAgent();
    const { container } = render(
      <Badge removable onRemove={(details) => details.cancel()}>
        Owner
      </Badge>,
    );
    const kept = await act(() => agent.act({ steps: [{ ref: "Owner", action: "remove" }] }));
    expect(kept.error?.message).toContain("kept this badge");
    expect(container.querySelector("[data-removed]")).toBeNull();
    expect(labels(container)).toEqual(["Owner"]);
  });
});
