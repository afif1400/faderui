import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemCheckbox,
  type TreeItemData,
  TreeItemIndicator,
  TreeItemLabel,
} from "@/components/ui/tree";

afterEach(cleanup);

const FILES: TreeItemData[] = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "src/index.ts", label: "index.ts" },
      { value: "src/locked.ts", label: "locked.ts", disabled: true },
    ],
  },
  { value: "readme", label: "README.md" },
];

function Nodes({ items, checkable }: { items: TreeItemData[]; checkable?: boolean }) {
  return items.map((item) => (
    <TreeItem key={item.value} value={item.value} disabled={item.disabled}>
      <TreeItemLabel>
        {item.children ? <TreeItemIndicator /> : null}
        {checkable ? <TreeItemCheckbox /> : null}
        <span>{item.label}</span>
      </TreeItemLabel>
      {item.children ? (
        <TreeGroup>
          <Nodes items={item.children} checkable={checkable} />
        </TreeGroup>
      ) : null}
    </TreeItem>
  ));
}

describe("Tree", () => {
  test("passes axe, expands/collapses via keyboard, supports typeahead, and works via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Tree aria-label="Files" items={FILES}>
          <Nodes items={FILES} />
        </Tree>

        <Tree aria-label="Locked tree" items={FILES} disabled>
          <Nodes items={FILES} />
        </Tree>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const filesTree = getByRole("tree", { name: "Files" });
    const srcItem = within(filesTree).getByRole("treeitem", { name: "src" });
    expect(srcItem.getAttribute("aria-expanded")).toBe("false");
    expect(within(filesTree).queryByRole("treeitem", { name: "index.ts" })).toBeNull();

    // Right arrow expands branch
    act(() => {
      srcItem.focus();
    });
    fireEvent.keyDown(srcItem, { key: "ArrowRight" });
    expect(srcItem.getAttribute("aria-expanded")).toBe("true");
    const indexItem = within(filesTree).getByRole("treeitem", { name: "index.ts" });
    expect(indexItem).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);

    // Right arrow again enters first child
    fireEvent.keyDown(srcItem, { key: "ArrowRight" });
    expect(document.activeElement).toBe(indexItem);

    // Typeahead jumps to README.md
    fireEvent.keyDown(indexItem, { key: "r" });
    const readmeItem = within(filesTree).getByRole("treeitem", { name: "README.md" });
    expect(document.activeElement).toBe(readmeItem);

    // Enter selects README.md
    fireEvent.keyDown(readmeItem, { key: "Enter" });
    expect(readmeItem.getAttribute("aria-selected")).toBe("true");

    // Agent snapshot & act
    const snap = agent.snapshot();
    const filesEntry = snap.find((item) => item.component === "tree" && item.label === "Files");
    if (!filesEntry) throw new Error("Expected Files tree in agent snapshot");

    const selectRes = await act(() =>
      agent.act({ steps: [{ ref: filesEntry.ref, action: "setValue", args: ["src/index.ts"] }] }),
    );
    expect(selectRes.ok).toBe(true);
    expect(indexItem.getAttribute("aria-selected")).toBe("true");

    const collapseRes = await act(() =>
      agent.act({ steps: [{ ref: filesEntry.ref, action: "collapse", args: ["src"] }] }),
    );
    expect(collapseRes.ok).toBe(true);
    expect(srcItem.getAttribute("aria-expanded")).toBe("false");

    // Disabled tree refuses agent action
    const lockedEntry = snap.find(
      (item) => item.component === "tree" && item.label === "Locked tree",
    );
    if (lockedEntry) {
      const refused = await act(() =>
        agent.act({ steps: [{ ref: lockedEntry.ref, action: "setValue", args: ["readme"] }] }),
      );
      expect(refused.ok).toBe(false);
    }
  });

  test("takes className as a function of its state on every part", () => {
    const { container } = render(
      <Tree
        aria-label="Styled"
        items={FILES}
        checkable
        defaultExpanded={["src"]}
        className={() => "fn-root"}
      >
        <TreeItem value="src" className={(state) => (state.expanded ? "fn-item-open" : "fn-item")}>
          <TreeItemLabel className={(state) => (state.expanded ? "fn-label-open" : "fn-label")}>
            <TreeItemIndicator className={() => "fn-indicator"} />
            <TreeItemCheckbox className={() => "fn-checkbox"} />
            src
          </TreeItemLabel>
          <TreeGroup className={() => "fn-children"}>
            <TreeItem value="src/index.ts">
              <TreeItemLabel>index.ts</TreeItemLabel>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
      </Tree>,
    );
    expect(container.querySelector(".fn-root")?.className).toContain("rounded-xl");
    expect(container.querySelector(".fn-item-open")?.className).toContain("flex-col");
    expect(container.querySelector(".fn-label-open")?.className).toContain("rounded-lg");
    expect(container.querySelector(".fn-indicator")?.className).toContain("size-4");
    expect(container.querySelector(".fn-checkbox")?.className).toContain("size-4");
    expect(container.querySelector(".fn-children")?.className).toContain("overflow-hidden");
  });
});
