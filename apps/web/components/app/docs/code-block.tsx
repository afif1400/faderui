import { FileIcon } from "lucide-react";
import type { HighlightedCode } from "@/lib/highlight";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { ExpandableCode } from "./expandable-code";

/** Pass a block from `highlight()` (lib/highlight.ts), run in the page's loader. */
type Props = HighlightedCode & {
  className?: string;
};

/** Styles for Shiki output: line padding, highlights, diffs and focus. */
export const CODE_BODY_CLASS = cn(
  "relative",
  "px-0 py-4 text-[13px] leading-relaxed",
  "[&_pre]:!bg-transparent [&_pre]:!p-0",
  "[&_code]:font-mono [&_code]:text-[13px]",
  "[&_.shiki]:bg-transparent",
  "[&_.line]:px-5",
  "[&_.highlighted]:bg-foreground/[0.07] [&_.highlighted]:border-l-2 [&_.highlighted]:border-sky [&_.highlighted]:!pl-[18px]",
  "[&_.diff.add]:bg-green-500/10 [&_.diff.add]:border-l-2 [&_.diff.add]:border-green-500 [&_.diff.add]:!pl-[18px]",
  "[&_.diff.remove]:bg-red-500/10 [&_.diff.remove]:border-l-2 [&_.diff.remove]:border-red-500 [&_.diff.remove]:!pl-[18px]",
  "[&_.focused]:opacity-100 [&_pre:has(.focused)_.line:not(.focused)]:opacity-30",
  "[&_pre:has(.focused)_.line:not(.focused)]:transition-opacity",
);

export function CodeBlock({ code, html, filename, className }: Props) {
  const fileDir = filename ? filename.split("/").slice(0, -1).join("/") : null;
  const fileName = filename ? filename.split("/").pop() : null;

  return (
    <div
      className={cn(
        // One framed surface: the file row on top, the code under its seam.
        "group relative overflow-hidden rounded-[14px] border border-border bg-background font-mono text-[13px]",
        className,
      )}
    >
      {filename ? (
        <div className="flex items-center justify-between gap-3 border-b border-border py-1.5 pr-1.5 pl-4">
          <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <FileIcon aria-hidden="true" className="size-3.5 shrink-0 text-ink-3" />
            <span className="truncate">
              {fileDir ? <span>{fileDir}/</span> : null}
              <span className="font-medium text-foreground">{fileName}</span>
            </span>
          </span>
          <CopyButton text={code} />
        </div>
      ) : (
        <div className="absolute top-2 right-2 z-10">
          <CopyButton text={code} />
        </div>
      )}
      <ExpandableCode>
        <div className={cn(CODE_BODY_CLASS, !filename && "pr-12")} dangerouslySetInnerHTML={{ __html: html }} />
      </ExpandableCode>
    </div>
  );
}
