import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { PromptSuggestions } from "@/components/ui/prompt-suggestions";

afterEach(cleanup);

const STARTERS = [
  "Summarize this week's incidents",
  { id: "draft", label: "Draft a release note", prompt: "Draft a release note for v2.4 from the merged pull requests" },
  "Compare plan costs",
];

const entryOf = (agent: ReturnType<typeof createAgent>) => {
  const entry = agent.snapshot().find((item) => item.component === "prompt-suggestions" && !item.offPage);
  if (!entry) throw new Error("Expected a prompt-suggestions entry in the agent snapshot");
  return entry;
};

const pills = (container: HTMLElement) =>
  [...container.querySelectorAll("button")].filter((button) => !button.hasAttribute("data-leaving"));

describe("PromptSuggestions", () => {
  test("passes axe, is one tab stop with arrow keys, and a chosen pill leaves with focus kept", async () => {
    const chosen: string[] = [];
    const { container, getByRole } = render(
      <PromptSuggestions suggestions={STARTERS} onSelect={(prompt) => chosen.push(prompt)} />,
    );
    expect((await axe(container)).violations).toEqual([]);
    const toolbar = getByRole("toolbar", { name: "Suggested prompts" });
    const buttons = [...toolbar.querySelectorAll("button")];
    expect(buttons.map((button) => button.tabIndex)).toEqual([0, -1, -1]);

    buttons[0]?.focus();
    fireEvent.keyDown(buttons[0] as HTMLElement, { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[1] as HTMLElement);

    fireEvent.click(buttons[1] as HTMLElement);
    expect(chosen).toEqual(["Draft a release note for v2.4 from the merged pull requests"]);
    // The pill leaves, and focus moves on to its neighbour instead of being lost.
    expect(document.activeElement?.textContent).toBe("Compare plan costs");
    await waitFor(() => expect(pills(container).map((button) => button.textContent)).toEqual([
      "Summarize this week's incidents",
      "Compare plan costs",
    ]));
    expect(container.querySelector("[aria-live]")?.textContent).toBe("Sent: Draft a release note");
  });

  test("a new set brings every pill back, and the scrolling row keeps its own semantics", async () => {
    const { container, getByRole, rerender } = render(<PromptSuggestions suggestions={STARTERS} layout="scroll" />);
    expect(getByRole("toolbar").getAttribute("aria-orientation")).toBe("horizontal");
    fireEvent.click(getByRole("button", { name: "Compare plan costs" }));
    await waitFor(() => expect(pills(container)).toHaveLength(2));
    rerender(<PromptSuggestions suggestions={["Show the diff", "Open a ticket"]} layout="scroll" />);
    await waitFor(() => expect(pills(container).map((button) => button.textContent)).toEqual(["Show the diff", "Open a ticket"]));
    expect((await axe(container)).violations).toEqual([]);

    // An empty set renders a row with nothing to press.
    rerender(<PromptSuggestions suggestions={[]} />);
    await waitFor(() => expect(pills(container)).toHaveLength(0));
  });

  test("an agent lists the suggestions and picks one; refused, unknown and disabled picks fail", async () => {
    const agent = createAgent();
    const chosen: string[] = [];
    function Row({ disabled = false, keep = false }: { disabled?: boolean; keep?: boolean }) {
      return (
        <PromptSuggestions
          suggestions={STARTERS}
          disabled={disabled}
          onSelect={(prompt) => {
            chosen.push(prompt);
            return keep ? false : undefined;
          }}
        />
      );
    }
    const { container, rerender } = render(<Row />);
    expect(entryOf(agent) as unknown).toEqual({
      ref: expect.any(String),
      component: "prompt-suggestions",
      label: "Suggested prompts",
      chosen: null,
      disabled: false,
      items: [
        { value: "Summarize this week's incidents", label: "Summarize this week's incidents" },
        { value: "draft", label: "Draft a release note" },
        { value: "Compare plan costs", label: "Compare plan costs" },
      ],
      actions: ["select"],
    });
    const { ref } = entryOf(agent);

    const picked = await act(() => agent.act({ steps: [{ ref, action: "select", args: ["draft a release note"] }] }));
    expect(picked.ok).toBe(true);
    expect(chosen).toEqual(["Draft a release note for v2.4 from the merged pull requests"]);
    expect(entryOf(agent)).toMatchObject({ chosen: "draft" });
    expect(entryOf(agent).items).toHaveLength(2);
    await waitFor(() => expect(pills(container)).toHaveLength(2));

    const again = await act(() => agent.act({ steps: [{ ref, action: "select", args: ["draft"] }] }));
    expect(again.error?.message).toContain("Its suggestions: Summarize this week's incidents, Compare plan costs.");

    rerender(<Row keep />);
    const kept = await act(() => agent.act({ steps: [{ ref, action: "select", args: ["Compare plan costs"] }] }));
    expect(kept.error?.message).toContain("did not take the suggestion");
    expect(pills(container)).toHaveLength(2);
    expect(container.querySelector("[aria-live]")?.textContent).toBe("Could not use that suggestion");

    rerender(<Row disabled />);
    const blocked = await act(() => agent.act({ steps: [{ ref, action: "select", args: ["Compare plan costs"] }] }));
    expect(blocked.ok).toBe(false);
    expect(pills(container).every((button) => button.disabled)).toBe(true);
    expect(chosen).toHaveLength(2);
  });
});
