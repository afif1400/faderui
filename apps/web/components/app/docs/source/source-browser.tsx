"use client";

import { FileCode2, Folder as FolderIcon } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
} from "@/components/ui/tree";
import type { SourceBundle, SourceRef } from "@/lib/source-cache";
import { loadSourceFile } from "@/lib/source-file-fn";
import { cn } from "@/lib/utils";
import { CODE_BODY_CLASS } from "../code-block";
import { CopyButton } from "../copy-button";
import { CodeHtml, sourceText } from "./code-html";

type Folder = { name: string; path: string; folders: Map<string, Folder>; files: SourceRef[] };

const FOLDER = "dir:";

function buildTree(files: SourceRef[]): Folder {
  const root: Folder = { name: "", path: "", folders: new Map(), files: [] };
  for (const file of files) {
    const parts = file.path.split("/");
    let node = root;
    for (const part of parts.slice(0, -1)) {
      const path = node.path ? `${node.path}/${part}` : part;
      let next = node.folders.get(part);
      if (!next) {
        next = { name: part, path, folders: new Map(), files: [] };
        node.folders.set(part, next);
      }
      node = next;
    }
    node.files.push(file);
  }
  return root;
}

function renderFolder(folder: Folder): ReactNode[] {
  const folders = [...folder.folders.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((child) => (
      <TreeItem key={child.path} value={`${FOLDER}${child.path}`} label={child.name}>
        <TreeItemLabel className="text-xs">
          <TreeItemIndicator />
          <FolderIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{child.name}</span>
        </TreeItemLabel>
        <TreeGroup>{renderFolder(child)}</TreeGroup>
      </TreeItem>
    ));
  const files = [...folder.files]
    .sort((a, b) => a.path.localeCompare(b.path))
    .map((file) => {
      const fileName = file.path.split("/").pop() ?? file.path;
      return (
        <TreeItem key={file.hash} value={file.hash} label={fileName}>
          <TreeItemLabel className="text-xs">
            <span aria-hidden="true" className="size-4 shrink-0" />
            <FileCode2 aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{fileName}</span>
          </TreeItemLabel>
        </TreeItem>
      );
    });
  return [...folders, ...files];
}

function ancestors(path: string) {
  const parts = path.split("/").slice(0, -1);
  return parts.map((_, index) => `${FOLDER}${parts.slice(0, index + 1).join("/")}`);
}

function allFilesText(files: SourceRef[]) {
  return Promise.all(files.map((file) => loadSourceFile(file.hash))).then((loaded) =>
    loaded.map((file, index) => `// ${files[index].path}\n${file?.code ?? ""}`).join("\n\n"),
  );
}

/**
 * Everything a component installs, one file at a time: a v1 `Tree` on the left
 * and the selected file on the right.
 */
export function SourceBrowser({ bundle, id }: { bundle: SourceBundle; id: string }) {
  const t = useTranslations("Docs.component");
  const [selected, setSelected] = useState(bundle.selected);
  const file = bundle.files.find((ref) => ref.hash === selected) ?? bundle.files[0];
  const tree = useMemo(() => buildTree(bundle.files), [bundle.files]);
  const initialFile = bundle.files.find((ref) => ref.hash === bundle.selected);
  const defaultExpanded = useMemo(
    () => (initialFile ? ancestors(initialFile.path) : []),
    [initialFile],
  );
  const dir = file.path.split("/").slice(0, -1).join("/");
  const name = file.path.split("/").pop();

  return (
    <div className="flex flex-col md:h-[520px] md:flex-row">
      <div className="max-h-48 shrink-0 overflow-y-auto border-b border-border p-2 md:max-h-none md:w-60 md:border-r md:border-b-0">
        <Tree
          value={selected}
          onValueChange={(value) => {
            if (typeof value === "string" && !value.startsWith(FOLDER)) setSelected(value);
          }}
          defaultExpanded={defaultExpanded}
          aria-label={t("files")}
          className="border-0 bg-transparent p-0 shadow-none"
        >
          {renderFolder(tree)}
        </Tree>
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 py-2 pr-2 pl-5">
          <p className="flex min-w-0 flex-1 font-mono text-xs text-muted-foreground">
            {dir ? <span className="min-w-0 truncate">{dir}/</span> : null}
            <span className="shrink-0 font-medium text-foreground">{name}</span>
          </p>
          <span className="hidden shrink-0 text-xs text-muted-foreground tabular-nums sm:inline">
            {t("lines", { count: file.lines })}
          </span>
          <CopyButton text={() => allFilesText(bundle.files)} label={t("copyAll")} />
          <CopyButton text={() => sourceText(file.hash)} />
        </div>
        <div className="max-h-[420px] min-h-0 flex-1 overflow-auto md:max-h-none">
          <CodeHtml
            key={file.hash}
            id={id}
            hash={file.hash}
            lines={file.lines}
            className={cn(CODE_BODY_CLASS, "pt-1")}
          />
        </div>
      </div>
    </div>
  );
}
