import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { DiffReview, type DiffReviewDecisions, type DiffReviewFile } from "@/components/ui/diff-review";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
// An agent's decision waits on the app's next render, outside any one act() call.
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

const numbered = (count: number) => Array.from({ length: count }, (_, index) => `line ${index + 1}`);
const BEFORE = numbered(20);
// Line 3 is reworded, a line is added after line 15, and line 20 is removed.
const AFTER = [...BEFORE.slice(0, 2), "line three", ...BEFORE.slice(3, 15), "new line", ...BEFORE.slice(15, 19)];
const FILES: DiffReviewFile[] = [{ path: "src/a.ts", before: `${BEFORE.join("\n")}\n`, after: `${AFTER.join("\n")}\n` }];

/** A hunk's buttons swap through Motion's exit, which runs on real frames. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 400));

const reviewEntry = (agent: ReturnType<typeof createAgent>) =>
  agent.snapshot().find((item) => item.component === "diff-review" && !item.offPage);

const hunk = (index: number) => document.querySelector(`fieldset[aria-label^="Change ${index} of"]`) as HTMLElement;

function Owned({ refuse = false, allow = true }: { refuse?: boolean; allow?: boolean }) {
  const [decisions, setDecisions] = useState<DiffReviewDecisions>({});
  return (
    <DiffReview
      files={FILES}
      decisions={decisions}
      onDecisionsChange={(next) => {
        if (!refuse) setDecisions(next);
      }}
      allowAgentDecisions={allow}
    />
  );
}

describe("DiffReview", () => {
  test("passes axe, counts lines, marks changed words and opens folded lines", async () => {
    const { container, getByRole, getAllByRole } = render(<DiffReview files={FILES} />);
    expect((await axe(container)).violations).toEqual([]);
    const file = getByRole("region", { name: "src/a.ts" });
    expect(file.textContent).toContain("2 lines added, 2 lines removed");
    expect(getAllByRole("group", { name: /^Change \d of 2 in src\/a\.ts$/ })).toHaveLength(2);
    expect(hunk(1).textContent).toContain("@@ -1,6 +1,6 @@");
    expect(hunk(1).textContent).toContain("Removed: line 3");
    expect(hunk(1).textContent).toContain("Added: line three");
    // Only the changed word is marked, not the whole line.
    expect([...hunk(1).querySelectorAll("mark")].map((mark) => mark.textContent)).toEqual(["3", "three"]);
    // A line reworded below a brand new one is still compared with the line it replaced.
    const moved = render(
      <DiffReview files={[{ path: "b.ts", before: "save(all, one);\n", after: "cache.set(id);\nsave(all, two);\n" }]} />,
    );
    expect([...moved.container.querySelectorAll("mark")].map((mark) => mark.textContent)).toEqual(["one", "two"]);
    moved.unmount();
    // Rows 7 to 12 sit between the two hunks.
    expect(file.textContent).not.toContain("line 9");
    const fold = getByRole("button", { name: "Show 6 unchanged lines" });
    fold.focus();
    fireEvent.click(fold);
    expect(file.textContent).toContain("line 9");
    expect((await axe(container)).violations).toEqual([]);
  });

  test("a person accepts, rejects, undoes and sees the decided state", async () => {
    const changes: string[] = [];
    const { getByRole } = render(
      <DiffReview files={FILES} onDecisionsChange={(_, details) => changes.push(`${details.action}:${details.hunk ?? ""}`)} />,
    );
    const accept = getByRole("button", { name: "Accept change 1 in src/a.ts" });
    accept.focus();
    fireEvent.click(accept);
    expect(hunk(1).dataset.decision).toBe("accepted");
    await settle();
    expect(within(hunk(1)).getByText("Accepted")).toBeTruthy();
    // Focus follows to the change's own Undo instead of dropping to the page.
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Undo decision on change 1 in src/a.ts");
    await waitFor(() => expect(getByRole("status").textContent).toBe("Change 1 in src/a.ts accepted"));
    expect(getByRole("group", { name: "Review changes" }).textContent).toContain("1 of 2 changes reviewed");

    fireEvent.click(getByRole("button", { name: "Undo last decision" }));
    expect(hunk(1).dataset.decision).toBe("pending");
    await waitFor(() => expect(getByRole("status").textContent).toBe("Change 1 in src/a.ts undecided again"));
    await settle();
    expect((getByRole("button", { name: "Undo last decision" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(getByRole("button", { name: "Reject change 2 in src/a.ts" }));
    fireEvent.click(getByRole("button", { name: "Accept all" }));
    await waitFor(() =>
      expect(getByRole("status").textContent).toBe(
        "Change 1 in src/a.ts accepted. All 2 reviewed: 1 accepted, 1 rejected",
      ),
    );
    expect(getByRole("group", { name: "Review changes" }).dataset.decided).toBe("");
    expect((getByRole("button", { name: "Accept all" }) as HTMLButtonElement).disabled).toBe(true);

    // A decided change has its own undo.
    await settle();
    fireEvent.click(getByRole("button", { name: "Undo decision on change 2 in src/a.ts" }));
    expect(hunk(2).dataset.decision).toBe("pending");
    expect(changes).toEqual(["accept:src/a.ts#1", "undo:", "reject:src/a.ts#2", "acceptAll:", "reset:src/a.ts#2"]);
  });

  test("by default an agent reads every file and decision but cannot approve the change", async () => {
    const agent = createAgent();
    render(<DiffReview files={FILES} defaultDecisions={{ "src/a.ts#2": "rejected" }} />);
    const entry = reviewEntry(agent);
    expect(entry).toEqual({
      ref: entry?.ref as string,
      component: "diff-review",
      label: "Review changes",
      files: [
        {
          path: "src/a.ts",
          added: 2,
          removed: 2,
          hunks: [
            { id: "src/a.ts#1", oldLines: "1-6", newLines: "1-6", added: 1, removed: 1, decision: "pending" },
            { id: "src/a.ts#2", oldLines: "13-20", newLines: "13-20", added: 1, removed: 1, decision: "rejected" },
          ],
        },
      ],
      counts: { files: 1, added: 2, removed: 2, hunks: 2, accepted: 0, rejected: 1, pending: 1 },
      decided: false,
      canUndo: false,
      disabled: false,
      actions: [],
    });
    for (const [action, args] of [
      ["accept", ["src/a.ts#1"]],
      ["acceptAll", []],
      ["press", ["Accept"]],
      ["click", ["Accept all"]],
    ] as const) {
      const refused = await agent.act({ steps: [{ ref: "Review changes", action, args: [...args] }] });
      expect(refused.ok).toBe(false);
    }
    expect(hunk(1).dataset.decision).toBe("pending");
    expect(reviewEntry(agent)).toMatchObject({ counts: { accepted: 0, pending: 1 } });
  });

  test("with permission an agent decides, and is told when the app does not take it", async () => {
    const agent = createAgent();
    const { unmount } = render(<Owned />);
    expect(reviewEntry(agent)?.actions).toEqual(["accept", "reject", "acceptAll", "rejectAll", "undo"]);

    const accepted = await agent.act({ steps: [{ ref: "Review changes", action: "accept", args: ["src/a.ts#1"] }] });
    expect(accepted.ok).toBe(true);
    expect(hunk(1).dataset.decision).toBe("accepted");
    const again = await agent.act({ steps: [{ ref: "Review changes", action: "accept", args: ["src/a.ts#1"] }] });
    expect(again.ok).toBe(false);
    expect(again.error?.message).toContain("already accepted");
    const unknown = await agent.act({ steps: [{ ref: "Review changes", action: "reject", args: ["src/b.ts#1"] }] });
    expect(unknown.error?.message).toContain('No change "src/b.ts#1"');

    const all = await agent.act({ steps: [{ ref: "Review changes", action: "rejectAll" }] });
    expect(all.ok).toBe(true);
    expect(reviewEntry(agent)).toMatchObject({ decided: true, canUndo: true, counts: { accepted: 1, rejected: 1 } });
    const undone = await agent.act({ steps: [{ ref: "Review changes", action: "undo" }] });
    expect(undone.ok).toBe(true);
    expect(hunk(2).dataset.decision).toBe("pending");
    unmount();

    // The app holds the decisions and keeps them: the agent hears that nothing changed.
    render(<Owned refuse />);
    const refused = await agent.act({ steps: [{ ref: "Review changes", action: "accept", args: ["src/a.ts#2"] }] });
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("did not take the accept of src/a.ts#2");
    expect(hunk(2).dataset.decision).toBe("pending");
    expect(document.querySelector('[role="status"]')?.textContent).toBe("");
  });

  test("disabled blocks people and agents", async () => {
    const agent = createAgent();
    const { getByRole } = render(<DiffReview files={FILES} allowAgentDecisions disabled />);
    expect(reviewEntry(agent)).toMatchObject({ disabled: true });
    const refused = await agent.act({ steps: [{ ref: "Review changes", action: "acceptAll" }] });
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("takes no acceptAll now");
    const accept = getByRole("button", { name: "Accept change 1 in src/a.ts" }) as HTMLButtonElement;
    expect(accept.disabled).toBe(true);
    fireEvent.click(accept);
    expect(hunk(1).dataset.decision).toBe("pending");
  });

  test("handles no change, new and deleted files, and large inputs", () => {
    const same = render(<DiffReview files={[{ path: "same.ts", before: "a\nb\n", after: "a\nb\n" }]} />);
    expect(same.getByRole("region", { name: "same.ts" }).textContent).toContain("No changes");
    expect((same.getByRole("button", { name: "Accept all" }) as HTMLButtonElement).disabled).toBe(true);
    same.unmount();

    const none = render(<DiffReview files={[]} />);
    expect(none.getAllByText("No changes").length).toBeGreaterThan(0);
    none.unmount();

    const agent = createAgent();
    const created = render(
      <DiffReview
        files={[
          { path: "new.ts", before: "", after: "one\ntwo\n" },
          { path: "old.ts", before: "gone\n", after: "" },
        ]}
      />,
    );
    expect(reviewEntry(agent)?.counts).toEqual({ files: 2, added: 2, removed: 1, hunks: 2, accepted: 0, rejected: 0, pending: 2 });
    const sides = reviewEntry(agent)?.files as { hunks: { oldLines: string; newLines: string }[] }[];
    expect(sides.map((file) => [file.hunks[0].oldLines, file.hunks[0].newLines])).toEqual([
      ["none", "1-2"],
      ["1-1", "none"],
    ]);
    expect(created.getByRole("region", { name: "new.ts" }).textContent).toContain("@@ -0,0 +1,2 @@");
    created.unmount();

    // 2,000 lines with scattered edits, and a full rewrite past the edit cap.
    const long = numbered(2000);
    const edited = long.map((line, index) => (index % 100 === 50 ? `${line} edited` : line));
    const rewritten = long.map((_, index) => `other ${index}`);
    const big = render(
      <DiffReview
        files={[
          { path: "big.ts", before: long.join("\n"), after: edited.join("\n") },
          { path: "rewrite.ts", before: long.join("\n"), after: rewritten.join("\n") },
        ]}
      />,
    );
    const files = reviewEntry(agent)?.files as { path: string; added: number; removed: number; hunks: unknown[] }[];
    expect(files[0]).toMatchObject({ added: 20, removed: 20 });
    expect(files[0].hunks).toHaveLength(20);
    expect(files[1]).toMatchObject({ added: 2000, removed: 2000 });
    expect(files[1].hunks).toHaveLength(1);
    big.unmount();
  });

  test("code wider than the card is a named tab stop, and code that fits is not", () => {
    const { queryAllByRole, unmount } = render(<DiffReview files={FILES} />);
    expect(queryAllByRole("group", { name: "Code in src/a.ts" })).toHaveLength(0);
    unmount();

    const width = Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth");
    Object.defineProperty(Element.prototype, "scrollWidth", { configurable: true, get: () => 900 });
    try {
      const wide = render(<DiffReview files={FILES} />);
      const code = wide.getAllByRole("group", { name: "Code in src/a.ts" });
      expect(code).toHaveLength(2);
      expect(code[0].tabIndex).toBe(0);
    } finally {
      if (width) Object.defineProperty(Element.prototype, "scrollWidth", width);
    }
  });
});
