"use client";

import { useEffect, useState } from "react";
import { getSingletonHighlighter, type Highlighter } from "shiki";
import { CODE_BODY, CODE_SURFACE } from "@/components/app/docs/code-block";
import { CopyButton } from "@/components/app/docs/copy-button";
import { DOCS_THEME_DARK, DOCS_THEME_LIGHT } from "@/lib/docs-code-theme";
import { cn } from "@/lib/utils";

// One shared highlighter for the page, created lazily on first render.
let hlPromise: Promise<Highlighter> | null = null;
function highlighter() {
  if (!hlPromise) {
    hlPromise = getSingletonHighlighter({ themes: [DOCS_THEME_LIGHT, DOCS_THEME_DARK], langs: ["tsx"] });
  }
  return hlPromise;
}

/** Code that changes with the controls, so it is coloured here and not in the page's loader. */
export function CodePanel({ code }: { code: string }) {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    highlighter().then((hl) => {
      if (cancelled) return;
      setHtml(
        hl.codeToHtml(code, {
          lang: "tsx",
          themes: { light: DOCS_THEME_LIGHT.name, dark: DOCS_THEME_DARK.name },
          defaultColor: false,
        }),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <div className={CODE_SURFACE}>
      <CopyButton
        text={code}
        className="absolute top-2.5 right-2.5 z-10 border-transparent bg-transparent hover:bg-surface-2"
      />
      {html ? (
        // shiki output; input is our own generated source, not user content
        <div className={cn(CODE_BODY, "mr-12")} dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        // pre-highlight fallback keeps layout stable on first paint
        <pre className={cn(CODE_BODY, "mr-12 px-5")}>
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
}
