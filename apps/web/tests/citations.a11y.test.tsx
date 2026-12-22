import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { CitationMark, type CitationSource, Citations } from "@/components/ui/citations";

afterEach(cleanup);

const SOURCES: CitationSource[] = [
  {
    id: "rfc",
    title: "HTTP Semantics",
    url: "https://www.rfc-editor.org/rfc/rfc9110",
    quote: "A client SHOULD NOT automatically retry a request with a non-idempotent method.",
  },
  { id: "guide", title: "Retry guidance", url: "https://learn.example.com/retries", site: "Example Learn" },
  { id: "notes", title: "Team notes" },
];

function Answer() {
  return (
    <Citations sources={SOURCES}>
      <p>
        Retry only idempotent calls <CitationMark source="rfc" />, and back off between tries{" "}
        <CitationMark source={2} />. <CitationMark source="missing" />
      </p>
    </Citations>
  );
}

const entryOf = (agent: ReturnType<typeof createAgent>) => {
  const entry = agent.snapshot().find((item) => item.component === "citations" && !item.offPage);
  if (!entry) throw new Error("Expected a citations entry in the agent snapshot");
  return entry;
};

const card = () => document.querySelector<HTMLElement>('[data-slot="popover-content"]');

describe("Citations", () => {
  test("passes axe, names marks, numbers sources and leaves out a mark for an unknown source", async () => {
    const { container, getByRole } = render(<Answer />);
    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("group", { name: "Answer with sources" })).toBeTruthy();
    const marks = [...container.querySelectorAll("[data-citation-mark]")];
    expect(marks.map((mark) => mark.getAttribute("aria-label"))).toEqual([
      "Source 1: HTTP Semantics",
      "Source 2: Retry guidance",
    ]);
    const rows = [...getByRole("list", { name: "Sources" }).querySelectorAll("li")];
    expect(rows.map((row) => row.textContent)).toEqual([
      "1HTTP Semanticsrfc-editor.org(opens in a new tab)",
      "2Retry guidanceExample Learn(opens in a new tab)",
      "3Team notes",
    ]);
    // A source without a url is not a link.
    expect(rows[2]?.querySelector("a")).toBeNull();
  });

  test("pressing a mark opens its card, and pointing at a source lights its marks", async () => {
    const { container } = render(<Answer />);
    const mark = container.querySelector<HTMLElement>('[data-citation-mark="rfc"]') as HTMLElement;
    fireEvent.click(mark);
    await waitFor(() => expect(card()?.textContent).toContain("HTTP Semantics"));
    expect(card()?.textContent).toContain("A client SHOULD NOT automatically retry");
    expect(card()?.getAttribute("aria-label")).toBe("Source 1: HTTP Semantics");
    expect(mark.hasAttribute("data-lit")).toBe(true);
    expect((await axe(card() as HTMLElement)).violations).toEqual([]);

    const row = container.querySelector<HTMLElement>('[data-citation-source="guide"]') as HTMLElement;
    fireEvent.pointerEnter(row);
    expect(container.querySelector('[data-citation-mark="guide"]')?.hasAttribute("data-lit")).toBe(true);
    expect(mark.hasAttribute("data-lit")).toBe(false);
    fireEvent.pointerLeave(row);
    expect(mark.hasAttribute("data-lit")).toBe(true);
  });

  test("Tab leaves a card that has no link, in both directions", async () => {
    const agent = createAgent();
    const { container, getByRole } = render(
      <>
        <Citations sources={SOURCES} showSources={false}>
          <p>
            Cap the attempts <CitationMark source="rfc" />, and keep the budget small <CitationMark source="notes" />.
          </p>
        </Citations>
        <button type="button">After</button>
      </>,
    );
    const mark = container.querySelector<HTMLElement>('[data-citation-mark="notes"]') as HTMLElement;
    const openAndEnter = async () => {
      await act(() => agent.act({ steps: [{ ref: entryOf(agent).ref, action: "open", args: ["notes"] }] }));
      await waitFor(() => expect(card()?.textContent).toContain("Team notes"));
      // Nothing inside takes focus, so the card itself holds it.
      act(() => card()?.focus());
      expect(document.activeElement).toBe(card());
    };

    await openAndEnter();
    fireEvent.keyDown(card() as HTMLElement, { key: "Tab" });
    expect(document.activeElement).toBe(getByRole("button", { name: "After" }));

    await openAndEnter();
    fireEvent.keyDown(card() as HTMLElement, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(mark);
  });

  test("an agent lists the sources, opens one by id, number or title, and closes it", async () => {
    const agent = createAgent();
    render(<Answer />);
    expect(entryOf(agent) as unknown).toEqual({
      ref: expect.any(String),
      component: "citations",
      label: "Answer with sources",
      open: null,
      items: [
        { value: "rfc", label: "HTTP Semantics" },
        { value: "guide", label: "Retry guidance" },
        { value: "notes", label: "Team notes" },
      ],
      actions: ["open", "close"],
    });
    const { ref } = entryOf(agent);

    const opened = await act(() => agent.act({ steps: [{ ref, action: "open", args: [2] }] }));
    expect(opened.ok).toBe(true);
    await waitFor(() => expect(card()?.textContent).toContain("Retry guidance"));
    expect(entryOf(agent)).toMatchObject({ open: "guide" });

    // A source with no mark in the text opens beside its row.
    const byTitle = await act(() => agent.act({ steps: [{ ref, action: "open", args: ["team notes"] }] }));
    expect(byTitle.ok).toBe(true);
    await waitFor(() => expect(entryOf(agent)).toMatchObject({ open: "notes" }));

    const unknown = await act(() => agent.act({ steps: [{ ref, action: "open", args: ["Blog post"] }] }));
    expect(unknown.error?.message).toContain('No source "Blog post". Its sources: 1. HTTP Semantics, 2. Retry guidance, 3. Team notes.');

    const closed = await act(() => agent.act({ steps: [{ ref, action: "close" }] }));
    expect(closed.ok).toBe(true);
    await waitFor(() => expect(entryOf(agent)).toMatchObject({ open: null }));
  });
});
