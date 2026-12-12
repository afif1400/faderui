import type { ThemeRegistration } from "shiki/core";

/**
 * The docs' code colours, from the site's tokens (`src/styles/globals.css`):
 * keywords apricot, functions and attributes sky, tags and types mint,
 * comments the faint ink. Plain text is the second ink. Every colour keeps
 * 4.5:1 on the page and card backgrounds of its theme.
 */
type Palette = {
  text: string;
  strong: string;
  keyword: string;
  string: string;
  fn: string;
  tag: string;
  comment: string;
  background: string;
};

const LIGHT: Palette = {
  text: "#54555a",
  strong: "#16171a",
  // A step darker than the light accent (#bf5520, 4.2:1 on the page).
  keyword: "#b34a12",
  string: "#a64a12",
  fn: "#2a66c8",
  tag: "#0f7a5c",
  comment: "#6b6c71",
  background: "#f4f4f1",
};

const DARK: Palette = {
  text: "#b3b4b8",
  strong: "#f4f4f1",
  keyword: "#ffad7a",
  string: "#ffc79e",
  fn: "#9cc4ff",
  tag: "#7fe0c0",
  comment: "#85868b",
  background: "#09090b",
};

function docsTheme(name: string, type: "light" | "dark", c: Palette): ThemeRegistration {
  return {
    name,
    type,
    fg: c.text,
    bg: c.background,
    colors: { "editor.foreground": c.text, "editor.background": c.background },
    tokenColors: [
      { scope: ["variable", "meta.definition.variable"], settings: { foreground: c.strong } },
      {
        scope: ["keyword", "storage", "constant.language", "variable.language"],
        settings: { foreground: c.keyword },
      },
      // Operators read as plain text, except the ones that are words.
      { scope: ["keyword.operator", "punctuation"], settings: { foreground: c.text } },
      {
        scope: ["keyword.operator.new", "keyword.operator.expression", "storage.type.function.arrow"],
        settings: { foreground: c.keyword },
      },
      {
        scope: [
          "string",
          "punctuation.definition.string",
          "constant.numeric",
          "constant.character",
          "support.constant.property-value",
        ],
        settings: { foreground: c.string },
      },
      {
        scope: ["entity.name.function", "support.function", "entity.other.attribute-name"],
        settings: { foreground: c.fn },
      },
      {
        scope: [
          "entity.name.tag",
          "support.class.component",
          "entity.name.type",
          "entity.name.class",
          "support.type",
          "support.class",
          "meta.object-literal.key",
          "support.type.property-name",
        ],
        settings: { foreground: c.tag },
      },
      {
        scope: ["comment", "punctuation.definition.comment"],
        settings: { foreground: c.comment, fontStyle: "italic" },
      },
    ],
  };
}

export const DOCS_THEME_LIGHT = docsTheme("faderui-light", "light", LIGHT);
export const DOCS_THEME_DARK = docsTheme("faderui-dark", "dark", DARK);
