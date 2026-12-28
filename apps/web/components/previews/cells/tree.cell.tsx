"use client";

import { FileCode2, Folder, FolderOpen } from "lucide-react";
import { useState } from "react";
import { Tree, TreeGroup, TreeItem, TreeItemIndicator, TreeItemLabel } from "@/components/ui/tree";

const FILES = [
  { value: "src", label: "src", children: [
    { value: "components", label: "components", children: [
      { value: "menu", label: "menu.tsx" },
      { value: "tree", label: "tree.tsx" },
    ] },
    { value: "ease", label: "ease.ts" },
  ] },
];

type Node = { value: string; label: string; children?: Node[] };

function Nodes({ nodes }: { nodes: Node[] }) {
  return nodes.map((node) => (
    <TreeItem key={node.value} value={node.value}>
      <TreeItemLabel>
        {(state) => (
          <>
            {node.children ? <TreeItemIndicator /> : <span className="size-4 shrink-0" aria-hidden="true" />}
            {node.children ? (
              state.expanded ? (
                <FolderOpen className="size-4 shrink-0 text-fader-accent" aria-hidden="true" />
              ) : (
                <Folder className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              )
            ) : (
              <FileCode2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            )}
            <span className="truncate">{node.label}</span>
          </>
        )}
      </TreeItemLabel>
      {node.children ? (
        <TreeGroup>
          <Nodes nodes={node.children} />
        </TreeGroup>
      ) : null}
    </TreeItem>
  ));
}

export function TreeCell() {
  const [value, setValue] = useState<string | null>("tree");
  return (
    <Tree aria-label="Files" items={FILES} defaultExpanded={["src", "components"]} value={value} onValueChange={setValue} sound className="w-full max-w-56 border-0 bg-transparent p-0 shadow-none">
      <Nodes nodes={FILES} />
    </Tree>
  );
}
