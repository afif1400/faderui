import { CodeFold } from "@/components/app/docs/code-fold";
import type { HighlightedCode } from "@/lib/highlight";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";

/** Clipped, not hidden: the button that folds long code again sticks to the bottom of the screen. */
export const CODE_SURFACE = "relative overflow-clip rounded-[16px] bg-card font-mono text-[13px]";

/** Shiki output: line padding, highlights, diffs and focus. */
export const CODE_BODY = cn(
  "relative overflow-x-auto py-5 text-[13px] leading-[1.7]",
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

/** A command is read whole, so it wraps, between its words: `--flag` is never cut after the dashes. Code keeps its lines and scrolls. */
const COMMAND = cn(
  "[&_pre]:whitespace-pre-wrap",
  "[&_.line]:inline-block [&_.line]:w-full [&_.line]:wrap-anywhere [&_.line>span]:inline-block",
);

/** Code from `highlight()` (lib/highlight.ts), run in the page's loader. A file says its name; a command needs none. */
export function CodeBlock({ code, html, lang, filename, className }: HighlightedCode & { className?: string }) {
  return (
    <div className={cn(CODE_SURFACE, className)}>
      {filename ? <p className="truncate px-5 pt-4 pr-14 text-xs leading-5 text-muted-foreground">{filename}</p> : null}
      <CopyButton
        text={code}
        className="absolute top-2.5 right-2.5 z-10 border-transparent bg-transparent hover:bg-surface-2"
      />
      <CodeFold lines={code.trimEnd().split("\n").length}>
        {/* With no name above it, the code ends before the button. */}
        <div
          className={cn(CODE_BODY, filename ? "pt-2" : "mr-12", lang === "bash" && COMMAND)}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </CodeFold>
    </div>
  );
}
