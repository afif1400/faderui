import { CODE_BODY, CODE_SURFACE } from "@/components/app/docs/code-block";
import { CodeFold } from "@/components/app/docs/code-fold";
import { CodeHtml } from "@/components/app/docs/source/code-html";
import type { SourceRef } from "@/lib/source-cache";

/** One source file, highlighted, on a quiet surface. */
export function CodeFile({ file }: { file: SourceRef }) {
  return (
    <div className={CODE_SURFACE}>
      <CodeFold lines={file.lines}>
        <CodeHtml key={file.hash} hash={file.hash} lines={file.lines} className={CODE_BODY} />
      </CodeFold>
    </div>
  );
}
