import type { ComponentPropsDoc, PropDoc } from "@/lib/props-extractor";

/** One prop as its page shows it. */
export type PropLine = {
  name: string;
  required: boolean;
  /** What it does, with code in backticks. */
  text: string;
  type: string;
  /** What it is when left out, unless the text says so. */
  fallback: string | null;
};

/** A component, or one of its parts, with the props of its own. */
export type PropSheet = {
  name: string;
  props: PropLine[];
  /** The usual props it takes too, by name. */
  usual: string[];
};

// Nearly every part takes these four, and on nearly every part they say the same.
// One that says something else is a prop like any other.
const USUAL = {
  className: /^(Class names, or a function|Extra classes, combined)/,
  style: /^(Styles, or a function|Inline style object)/,
  render: /^Renders your own element/,
  children: /^(Content, or a function|Content rendered inside)/,
};
const isUsual = ({ name, description }: PropDoc) => name in USUAL && USUAL[name as keyof typeof USUAL].test(description);

/** One value and nothing else: `min`, `0.8`, `"hex"`, `[0, 1]`. */
const ONE_VALUE = /^(?:"[^"]*"|`[^`]*`|\[[^\]]*\]|[^\s,]+)$/;

function toLine({ name, required, type, description, defaultValue }: PropDoc): PropLine {
  // Many descriptions end with their default. A plain one goes beside the type; one that needs words stays in the text.
  const [, text, said] = /^([\s\S]*?)\s*Default: ([\s\S]+?)\.?$/.exec(description) ?? [null, description, null];
  if (said !== null && !ONE_VALUE.test(said)) return { name, required, type, text: description, fallback: null };
  const value = said?.replace(/^`(.*)`$/, "$1") ?? defaultValue;
  // The extractor drops the quotes of a string.
  const fallback = value !== null && type.includes(`"${value}"`) ? `"${value}"` : value;
  return { name, required, type, text, fallback };
}

/** What a docs page says about the props of an item: its own, and those of its parts and types. */
export type PropsView = { own: PropSheet | null; parts: PropSheet[] };

/** Sorts the props of a file: `main` is the component the page is about, the rest are its parts. */
export function propsView(docs: ComponentPropsDoc[], main?: string): PropsView {
  const sheets = docs
    .filter((doc) => doc.props.length)
    .map(({ displayName, props }) => ({
      name: displayName,
      props: props.filter((prop) => !isUsual(prop)).map(toLine),
      usual: Object.keys(USUAL).filter((name) => props.some((prop) => prop.name === name && isUsual(prop))),
    }));
  const own = sheets.find((sheet) => sheet.name === main) ?? null;
  return { own, parts: sheets.filter((sheet) => sheet !== own) };
}
