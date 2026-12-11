"use client";

import { FileCode2, Folder, FolderOpen } from "lucide-react";
import { useState } from "react";
import {
  Tree,
  TreeGroup,
  TreeItem,
  type TreeItemData,
  TreeItemIndicator,
  TreeItemLabel,
} from "@/components/ui/tree";

const PROJECT_TREE: TreeItemData[] = [
  {
    value: "src",
    label: "src",
    children: [
      {
        value: "src/components",
        label: "components",
        children: [
          { value: "src/components/menu.tsx", label: "menu.tsx" },
          { value: "src/components/command.tsx", label: "command.tsx" },
          { value: "src/components/tree.tsx", label: "tree.tsx" },
        ],
      },
      { value: "src/ease.ts", label: "ease.ts" },
    ],
  },
  {
    value: "tests",
    label: "tests",
    children: [
      { value: "tests/menu.a11y.test.tsx", label: "menu.a11y.test.tsx" },
      { value: "tests/tree.a11y.test.tsx", label: "tree.a11y.test.tsx" },
    ],
  },
  { value: "package.json", label: "package.json" },
  { value: "README.md", label: "README.md" },
];

function RenderNodes({ nodes }: { nodes: TreeItemData[] }) {
  return nodes.map((node) => (
    <TreeItem key={node.value} value={node.value} disabled={node.disabled}>
      <TreeItemLabel>
        {(state) => (
          <>
            {node.children ? (
              <>
                <TreeItemIndicator />
                {state.expanded ? (
                  <FolderOpen
                    className="size-4 shrink-0 text-fader-accent"
                    aria-hidden="true"
                  />
                ) : (
                  <Folder
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </>
            ) : (
              <>
                <span className="size-4 shrink-0" aria-hidden="true" />
                <FileCode2
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </>
            )}
            <span className="truncate">{node.label}</span>
          </>
        )}
      </TreeItemLabel>
      {node.children ? (
        <TreeGroup>
          <RenderNodes nodes={node.children} />
        </TreeGroup>
      ) : null}
    </TreeItem>
  ));
}

export function TreePreview() {
  const [selected, setSelected] = useState<string | null>("src/components/tree.tsx");

  return (
    <div className="flex w-full max-w-xs flex-col gap-2.5">
      <Tree
        aria-label="Project explorer"
        items={PROJECT_TREE}
        defaultExpanded={["src", "src/components"]}
        value={selected}
        onValueChange={setSelected}
        sound
      >
        <RenderNodes nodes={PROJECT_TREE} />
      </Tree>

      <span className="truncate text-xs text-muted-foreground" aria-live="polite">
        Selected: {selected ?? "none"}
      </span>
    </div>
  );
}
