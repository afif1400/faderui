import {
  transformerNotationDiff,
  transformerNotationFocus,
  transformerNotationHighlight,
  transformerStyleToClass,
} from "@shikijs/transformers";
import type { ShikiTransformer } from "shiki/core";
import { DOCS_THEME_DARK, DOCS_THEME_LIGHT } from "@/lib/docs-code-theme";
import { codeToHtml } from "@/lib/docs-highlighter";

/** A code sample highlighted at build time, ready for `<CodeBlock {...block} />`. */
export type HighlightedCode = {
  code: string;
  html: string;
  lang: string;
  filename?: string;
};

const LANG_MAP: Record<string, string> = {
  tsx: "tsx",
  ts: "typescript",
  js: "javascript",
  jsx: "jsx",
  css: "css",
  json: "json",
  bash: "bash",
  sh: "bash",
};

/** A command wraps between its words: their spaces stand outside them, and an address may end a line before its file. */
const wrapsByWord: ShikiTransformer = {
  line(line) {
    line.children = line.children.flatMap((token) => {
      const text = token.type === "element" ? token.children[0] : undefined;
      if (token.type !== "element" || text?.type !== "text") return [token];
      const word = text.value.trimStart();
      const file = word.startsWith("http") ? word.lastIndexOf("/") + 1 : 0;
      token.children = [{ type: "text", value: word.slice(file) }];
      if (file) {
        token.children.unshift(
          { type: "text", value: word.slice(0, file) },
          { type: "element", tagName: "wbr", properties: {}, children: [] },
        );
      }
      return [{ type: "text", value: text.value.slice(0, text.value.length - word.length) }, token];
    });
  },
};

/**
 * Shiki runs only in static server functions, so the highlighter never
 * reaches the browser. Token colors become short shared classes instead of an
 * inline style on every span: pages that bundle many files (the Manual install
 * tab) otherwise ship megabytes of repeated style attributes. Class names hash
 * the colors, so blocks agree.
 */
export function highlight(
  code: string,
  { lang = "tsx", filename }: { lang?: string; filename?: string } = {},
): Promise<HighlightedCode> {
  // Every component page's Manual install tab re-highlights the same shared
  // `lib/` files; the prerender would otherwise redo about two thirds of its
  // Shiki work. Keyed on everything that shapes the result.
  const key = `${lang}\u0000${filename ?? ""}\u0000${code}`;
  let result = cache.get(key);
  if (!result) {
    result = render(code, lang, filename);
    // A failure is not worth remembering; the next caller tries again.
    result.catch(() => cache.delete(key));
    cache.set(key, result);
  }
  return result;
}

const cache = new Map<string, Promise<HighlightedCode>>();

async function render(code: string, lang: string, filename: string | undefined): Promise<HighlightedCode> {
  const shikiLang = LANG_MAP[lang.toLowerCase()] ?? lang;
  const styleToClass = transformerStyleToClass({ classPrefix: "k" });
  const highlighted = await codeToHtml(code, {
    lang: shikiLang,
    themes: {
      light: DOCS_THEME_LIGHT.name,
      dark: DOCS_THEME_DARK.name,
    },
    defaultColor: false,
    transformers: [
      transformerNotationHighlight(),
      transformerNotationDiff(),
      transformerNotationFocus(),
      styleToClass,
      ...(shikiLang === "bash" ? [wrapsByWord] : []),
    ],
  });
  return {
    code,
    html: `<style>${styleToClass.getCSS()}</style>${highlighted}`,
    lang: shikiLang,
    ...(filename ? { filename } : {}),
  };
}
