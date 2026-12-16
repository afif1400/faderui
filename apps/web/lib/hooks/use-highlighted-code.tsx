"use client";

import { type CSSProperties, type ReactNode, useEffect, useMemo, useSyncExternalStore } from "react";
import type { HighlighterCore, ThemedToken, ThemeRegistration } from "shiki/core";
import type { CodeBlockFile } from "@/components/ui/code-block";

const PLAIN = "var(--foreground)";
// A color leans toward the text color, so thin type keeps 4.5:1 on the card and on
// a marked line, in light and in dark.
const lean = (color: string, share: number) => `color-mix(in oklab, ${color} ${share}%, ${PLAIN})`;
// Purple and teal are not theme colors, so they are mixed from two that are. OKLCH
// goes around the color wheel and keeps them strong, where OKLAB goes through gray.
const COLORS = {
  quiet: "var(--muted-foreground)",
  keyword: lean("color-mix(in oklch, var(--sky) 55%, var(--destructive))", 88),
  function: lean("var(--sky)", 88),
  type: lean("color-mix(in oklch, var(--sky), var(--success))", 74),
  string: lean("var(--success)", 88),
  number: lean("var(--warning)", 58),
};

// Every color is a CSS variable of the page's own theme, so the code matches the
// site, and a switch between light and dark recolors it with nothing to run again.
// Shiki takes a later rule over an earlier one when both name a scope equally well.
const THEME: ThemeRegistration = {
  name: "faderui-code",
  fg: PLAIN,
  bg: "transparent",
  settings: [
    { scope: ["punctuation", "keyword.operator", "meta.brace"], settings: { foreground: COLORS.quiet } },
    {
      scope: [
        "keyword",
        "storage",
        "variable.language",
        "keyword.operator.new",
        "keyword.operator.expression",
        "keyword.operator.logical.python",
        "storage.type.function.arrow",
        "punctuation.definition.keyword",
      ],
      settings: { foreground: COLORS.keyword },
    },
    {
      scope: ["entity.name.function", "support.function", "meta.function-call.generic", "markup.underline.link"],
      settings: { foreground: COLORS.function },
    },
    {
      scope: [
        "entity.name.type",
        "entity.name.class",
        "entity.name.tag",
        "entity.name.namespace",
        "entity.other.inherited-class",
        "entity.other.attribute-name.class.css",
        "entity.other.attribute-name.id.css",
        "support.class",
        "support.type",
        "storage.type.primitive",
        "markup.heading",
      ],
      settings: { foreground: COLORS.type },
    },
    {
      scope: ["entity.other.attribute-name", "support.type.property-name", "support.type.vendored.property-name"],
      settings: { foreground: COLORS.function },
    },
    {
      scope: ["string", "punctuation.definition.string", "markup.inline.raw", "markup.inserted"],
      settings: { foreground: COLORS.string },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "constant.character.escape",
        "constant.other.color",
        "keyword.other.unit",
        "support.constant",
        "string.regexp",
      ],
      settings: { foreground: COLORS.number },
    },
    { scope: ["markup.deleted", "invalid"], settings: { foreground: "var(--destructive)" } },
    { scope: ["meta.template.expression", "meta.embedded.expression"], settings: { foreground: PLAIN } },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: COLORS.quiet, fontStyle: "italic" },
    },
    { scope: ["markup.bold"], settings: { fontStyle: "bold" } },
    { scope: ["markup.italic"], settings: { fontStyle: "italic" } },
  ],
};

// One highlighter for the page. Shiki and each language are separate downloads,
// fetched when the first block that needs them is on the page.
let highlighter: HighlighterCore | undefined;
let starting: Promise<HighlighterCore> | undefined;
const languages = new Map<string, "loading" | "ready" | "unknown">();
const listeners = new Set<() => void>();
/** Goes up with every language that becomes ready. */
let version = 0;

async function start() {
  const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
    import("shiki/core"),
    // Shiki's own engine in plain JavaScript: no WebAssembly file to download.
    import("shiki/engine/javascript"),
  ]);
  // Forgiving, so a pattern an older browser cannot run costs a color and not the page.
  return createHighlighterCore({ engine: createJavaScriptRegexEngine({ forgiving: true }), themes: [THEME], langs: [] });
}

async function load(language: string) {
  if (languages.has(language)) return;
  languages.set(language, "loading");
  try {
    starting ??= start().catch((error) => {
      starting = undefined;
      throw error;
    });
    const [core, { bundledLanguages }] = await Promise.all([starting, import("shiki/langs")]);
    const grammar = Object.hasOwn(bundledLanguages, language)
      ? bundledLanguages[language as keyof typeof bundledLanguages]
      : undefined;
    if (!grammar) {
      languages.set(language, "unknown");
      return;
    }
    await core.loadLanguage(grammar);
    highlighter = core;
    languages.set(language, "ready");
    version += 1;
    for (const listener of listeners) listener();
  } catch {
    // A download that failed leaves plain text, and the next block tries again.
    languages.delete(language);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Bits of Shiki's `FontStyle`, which is a value and would pull Shiki into the bundle.
const ITALIC = 1;
const BOLD = 2;

function styleOf({ color, fontStyle = 0 }: ThemedToken): CSSProperties | undefined {
  const style: CSSProperties = {};
  if (color && color !== PLAIN) style.color = color;
  if (fontStyle > 0 && fontStyle & ITALIC) style.fontStyle = "italic";
  if (fontStyle > 0 && fontStyle & BOLD) style.fontWeight = 600;
  return Object.keys(style).length > 0 ? style : undefined;
}

/** The code as colored spans with one line break per line, which is what `CodeBlock` lays out. */
function colorize(code: string, language: string): ReactNode {
  if (!highlighter || languages.get(language) !== "ready") return undefined;
  const lines = highlighter.codeToTokensBase(code.replace(/\n$/, ""), { lang: language, theme: THEME.name });
  return lines.flatMap((line, index) => [
    index > 0 ? "\n" : "",
    ...line.map((token) => {
      const style = styleOf(token);
      return style ? (
        <span key={token.offset} style={style}>
          {token.content}
        </span>
      ) : (
        token.content
      );
    }),
  ]);
}

/** Language and code of a file to color. */
type Source = [string, string] | null;

/**
 * Colors the files of a `CodeBlock` with Shiki, by each file's `language`. The
 * code is plain text until Shiki has loaded. A file that brings its own
 * `highlighted`, or has no language Shiki knows, comes back as it is.
 */
export function useHighlightedCode(files: CodeBlockFile[]): CodeBlockFile[] {
  // As text, because an app may build its list of files on every render.
  const sources = JSON.stringify(
    files.map((file) => (file.highlighted === undefined && file.language ? [file.language, file.code] : null)),
  );

  useEffect(() => {
    for (const source of JSON.parse(sources) as Source[]) if (source) load(source[0]);
  }, [sources]);

  const ready = useSyncExternalStore(
    subscribe,
    () => version,
    // The server sends plain text, so the first render in the browser is plain too.
    () => 0,
  );

  const highlighted = useMemo(
    () =>
      (JSON.parse(sources) as Source[]).map((source) =>
        source && ready > 0 ? colorize(source[1], source[0]) : undefined,
      ),
    [sources, ready],
  );

  return files.map((file, index) => (highlighted[index] ? { ...file, highlighted: highlighted[index] } : file));
}
