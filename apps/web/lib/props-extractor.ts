import path from "node:path";
import ts from "typescript";
import * as docgen from "react-docgen-typescript";
import { registry } from "@/lib/registry";

const PROJECT_ROOT = process.cwd();

export type PropDoc = {
  name: string;
  type: string;
  required: boolean;
  defaultValue: string | null;
  description: string;
};

export type ComponentPropsDoc = {
  displayName: string;
  props: PropDoc[];
};

function allRegisteredFiles(): string[] {
  const files = new Set<string>();
  for (const category of registry) {
    for (const comp of category.components) {
      files.add(path.join(PROJECT_ROOT, comp.file));
      for (const example of comp.examples ?? []) {
        files.add(path.join(PROJECT_ROOT, example.file));
      }
    }
  }
  return Array.from(files);
}

let program: ts.Program | null = null;

export function createDocsProgram(files: string[]) {
  const configPath = path.join(PROJECT_ROOT, "tsconfig.json");
  const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, PROJECT_ROOT);
  return ts.createProgram(files, {
    ...parsed.options,
    // Without it TypeScript prints a long type as `{ a: string; ... 11 more ...; }`.
    noErrorTruncation: true,
  });
}

function getProgram() {
  program ??= createDocsProgram(allRegisteredFiles());
  return program;
}

const isUiSdkFile = (file: string) => file.includes("/@ui-sdk/");
const isRepoFile = (file: string) => !file.includes("node_modules");

function declaredIn(symbol: ts.Symbol, matches: (file: string) => boolean): ts.Declaration[] {
  return (symbol.declarations ?? []).filter((decl) => matches(decl.getSourceFile().fileName));
}

/** A doc comment split into the text to show and what its tags say. */
type DocComment = { text: string; defaultValue: string | null; internal: boolean };

const NO_COMMENT: DocComment = { text: "", defaultValue: null, internal: false };

/** `{@link url label}` as its label, or as its target when it has none. */
function plainText(text: string) {
  return text
    .replace(/\{@link(?:code|plain)?\s+([^\s|}]+)(?:[\s|]+([^}]*))?\}/g, (_, target, label) => label?.trim() || target)
    .trim();
}

/** A default as the code would print it: one line, and a lone string without its quotes. */
function plainDefault(text: string) {
  return plainText(text)
    .replace(/\s+/g, " ")
    .replace(/^`([^`]+)`$/, "$1")
    .replace(/^"([^"]+)"$/, "$1")
    .replace(/`([\w.]+)`/g, "$1");
}

function commentOf(symbol: ts.Symbol, checker: ts.TypeChecker): DocComment {
  const tags = symbol.getJsDocTags(checker);
  // A prop two types declare has the tags of both; the last type is the more specific one.
  const defaultTag = tags.filter((tag) => tag.name === "defaultValue" || tag.name === "default").at(-1);
  return {
    text: plainText(ts.displayPartsToString(symbol.getDocumentationComment(checker))),
    defaultValue: (defaultTag && plainDefault(ts.displayPartsToString(defaultTag.text))) || null,
    internal: tags.some((tag) => tag.name === "internal"),
  };
}

/**
 * UI SDK's generic roots (`Accordion`, `Tabs`) ship a type whose comments were
 * lost in its build. The options type their module exports
 * (`AccordionOptions`) still has them.
 */
function commentFromOptions(prop: ts.Symbol, checker: ts.TypeChecker): DocComment {
  const declaration = declaredIn(prop, isUiSdkFile)[0];
  if (!declaration) return NO_COMMENT;
  let owner: ts.Node = declaration;
  while (owner.parent && !ts.isVariableDeclaration(owner) && !ts.isFunctionDeclaration(owner)) owner = owner.parent;
  const name = (ts.isVariableDeclaration(owner) || ts.isFunctionDeclaration(owner)) && owner.name?.getText();
  const module = checker.getSymbolAtLocation(declaration.getSourceFile());
  if (!name || !module) return NO_COMMENT;
  for (const exported of checker.getExportsOfModule(module)) {
    if (exported.name !== `${name}Options` && exported.name !== `${name}Props`) continue;
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const option = checker.getDeclaredTypeOfSymbol(symbol).getProperty(prop.name);
    const comment = option && commentOf(option, checker);
    if (comment?.text) return comment;
  }
  return NO_COMMENT;
}

/**
 * What a prop's doc comments say. A comment in this repo replaces the one the
 * same prop inherits from a library, so a component can correct it; a repo
 * comment with only a tag keeps the inherited text.
 */
function propComment(prop: ts.Symbol, checker: ts.TypeChecker): DocComment {
  const ownComments = declaredIn(prop, isRepoFile).flatMap((decl) => {
    const name = ts.getNameOfDeclaration(decl);
    const symbol = name && checker.getSymbolAtLocation(name);
    return symbol ? [commentOf(symbol, checker)] : [];
  });
  const own = ownComments.findLast((comment) => comment.text || comment.defaultValue || comment.internal);
  if (own?.text) return own;

  let inherited = commentOf(prop, checker);
  for (const root of checker.getRootSymbols(prop)) {
    if (inherited.text) break;
    if (root !== prop) inherited = commentOf(root, checker);
  }
  if (!inherited.text && !inherited.internal) inherited = commentFromOptions(prop, checker);
  return own ? { ...own, text: inherited.text } : inherited;
}

/** In TypeScript's checker but not in its public types; docgen calls it too. */
type UnionPropsChecker = ts.TypeChecker & {
  getAllPossiblePropertiesOfTypes(types: readonly ts.Type[]): ts.Symbol[];
};

type ExtractedProp = docgen.PropItem & { symbol: ts.Symbol; internal: boolean };

/**
 * docgen finds the components and their code defaults. Reading the props is
 * done here: docgen caches a prop by file and name, so parts declared in one
 * UI SDK file got each other's text and defaults (`DialogClose.disabled` read
 * as the trigger's), and it prints every doc tag into the description.
 */
class PropsParser extends docgen.Parser {
  constructor(private readonly types: ts.TypeChecker) {
    super(
      { getTypeChecker: () => types } as ts.Program,
      {
        shouldExtractLiteralValuesFromEnum: true,
        shouldRemoveUndefinedFromOptional: true,
        savePropValueAsString: true,
        skipChildrenPropWithoutDoc: false,
      },
    );
  }

  override getPropsInfo(
    propsParameter: ts.Symbol,
    codeDefaults: Record<string, string> = {},
  ): docgen.Props {
    const location = propsParameter.valueDeclaration;
    if (!location) return {};
    const propsType = this.types.getTypeOfSymbolAtLocation(propsParameter, location);
    // The members' props first, as docgen reads them: they set the row order,
    // and a union on its own only lists what its members share. The whole type
    // then has the final say on each prop.
    const symbols = new Map<string, ts.Symbol>();
    const members = propsType.isUnionOrIntersection()
      ? (this.types as UnionPropsChecker).getAllPossiblePropertiesOfTypes(propsType.types)
      : [];
    for (const symbol of [...members, ...propsType.getApparentProperties()]) symbols.set(symbol.name, symbol);

    const result: Record<string, ExtractedProp> = {};
    for (const [name, symbol] of symbols) {
      const comment = propComment(symbol, this.types);
      const codeDefault = codeDefaults[name];
      const required = !(symbol.flags & ts.SymbolFlags.Optional) && codeDefault === undefined;
      const defaultValue = codeDefault ?? comment.defaultValue;
      // A prop this repo narrows reads as `string & (string | string[])` once
      // both types are combined, so print the one written here.
      const own = declaredIn(symbol, isRepoFile).at(-1);
      const narrowed = own && declaredIn(symbol, (file) => !isRepoFile(file)).length > 0;
      const type = narrowed ? this.types.getTypeAtLocation(own) : this.types.getTypeOfSymbolAtLocation(symbol, location);
      const docgenType = this.getDocgenType(type, required);
      const values = namedUnionValues(symbol, docgenType.name, this.types);
      result[name] = {
        name,
        symbol,
        required,
        internal: comment.internal,
        description: comment.text,
        defaultValue: defaultValue === null ? null : { value: defaultValue },
        type: values ? { name: values } : docgenType,
      };
    }
    return result;
  }
}

/**
 * A named union (`ScrollAreaFade`) as the values it accepts, because the name
 * alone tells a reader nothing. React's own unions (`ReactNode`) stay named.
 */
function namedUnionValues(prop: ts.Symbol, text: string, checker: ts.TypeChecker): string | null {
  // Only the written type knows its name: adding `undefined` to it makes a new union.
  const written = prop.declarations?.findLast(ts.isPropertySignature)?.type;
  const type = written && checker.getTypeFromTypeNode(written);
  if (!type?.isUnion() || type.aliasSymbol?.name !== text) return null;
  if (!declaredIn(type.aliasSymbol, (file) => isRepoFile(file) || isUiSdkFile(file)).length) return null;
  const values = new Set<string>();
  for (const member of type.types) {
    if (member.flags & ts.TypeFlags.Undefined) continue;
    if (member.flags & ts.TypeFlags.BooleanLiteral) values.add("boolean");
    // `string & {}` is how a type accepts any string and still suggests the literals.
    else if (member.isIntersection() && member.types.some((part) => part.flags & ts.TypeFlags.String)) values.add("string");
    else if (member.getCallSignatures().length) values.add(`(${checker.typeToString(member)})`);
    else values.add(checker.typeToString(member));
  }
  // Literals first, `null` last.
  const rank = (value: string) => (value === "null" ? 2 : value.startsWith('"') ? 0 : 1);
  return [...values].sort((a, b) => rank(a) - rank(b)).join(" | ");
}

function formatType(prop: docgen.PropItem): string {
  if (prop.type?.name === "enum" && Array.isArray(prop.type.value)) {
    return prop.type.value.map((v: { value: string }) => v.value).join(" | ");
  }
  const name = prop.type?.name ?? "unknown";
  // docgen removes the first `| undefined` it meets, which can be one inside the type.
  return prop.required ? name : name.replace(/ \| undefined$/, "");
}

// What a prop does when its type says nothing: React's own types and some UI
// SDK parts carry no comment. They keep every row of the API table readable.
const COMMON_PROP_DESCRIPTIONS: Record<string, string> = {
  children: "Content rendered inside the component.",
  className: "Extra classes, combined with the ones the root element already has.",
  style: "Inline style object applied to the root element.",
  ref: "Ref to the root element.",
  id: "Id for the root element.",
  disabled: "Disables the control, so it can't be pressed or focused.",
};

// UI SDK describes these on its parts but not on its generic and inlined roots.
const STATE_PROP_DESCRIPTIONS: Record<string, string> = {
  children: "Content, or a function of the part's state that returns it.",
  style: "Styles, or a function of the part's state that returns them.",
  render:
    "Renders your own element: one that receives the part's props, or a function of the props and the state.",
};

// Working UI SDK props with no comment anywhere upstream. A comment on the
// prop in the component's own props type replaces the text here.
const UI_SDK_PROP_DESCRIPTIONS: Record<string, string> = {
  "CalendarWeekdays.children": "A function of the column's index that renders its weekday.",
  "CalendarWeeks.children": "A function of a cell that renders its day.",
  "DrawerClose.action":
    "Runs when the part is pressed, before the drawer closes. A returned Promise keeps the drawer open while it runs, and a rejection leaves it open.",
  "DrawerClose.value": "Reported as `returnValue` in `onOpenChange` and by the controller's `open()`.",
  "FileInputList.children": "The row for a file. Rendered once for each file.",
  "Label.htmlFor": "Id of the control the label names.",
  "Rating.children": "The star to draw, such as a `RatingItem`. Rendered once for each star.",
};

function describe(component: string, prop: ExtractedProp): string {
  if (prop.description) return prop.description;
  if (declaredIn(prop.symbol, isUiSdkFile).length) {
    const known = UI_SDK_PROP_DESCRIPTIONS[`${component}.${prop.name}`];
    if (known) return known;
    const takesState = prop.name === "render" || formatType(prop).includes("=>");
    if (takesState && STATE_PROP_DESCRIPTIONS[prop.name]) return STATE_PROP_DESCRIPTIONS[prop.name];
  }
  return COMMON_PROP_DESCRIPTIONS[prop.name] ?? "";
}

// Types like `ButtonProps = ComponentProps<typeof UiButton> & { ... }` bring
// in every UI SDK, motion and DOM attribute. Keep what changes how the part
// behaves and drop the raw HTML and ARIA attributes.
function belongsInTable(component: string, prop: ExtractedProp, description: string): boolean {
  if (prop.internal) return false;
  // Every Fader UI component accepts `className`, even when it only arrives
  // through a native or motion passthrough.
  if (prop.name === "className") return true;
  if (declaredIn(prop.symbol, isRepoFile).length) return true;
  // React declares `disabled` on form controls only, and every part that is
  // one stops its own action while it is set.
  if (prop.name === "disabled") return true;
  if (!declaredIn(prop.symbol, isUiSdkFile).length) return false;
  // `debug` is for UI SDK's own logging. `id` and `ref` work on every part, so
  // they only get a row where UI SDK says they do something more.
  if (prop.name === "debug") return false;
  if (prop.name === "id" || prop.name === "ref") return prop.description !== "";
  // A hook's argument is not a set of props, so only its described fields count.
  return description !== "" || (prop.required && !component.startsWith("use"));
}

/** The props of every component and hook a file in the program exports. */
export function readComponentProps(from: ts.Program, absPath: string): ComponentPropsDoc[] {
  const source = from.getSourceFile(absPath);
  const checker = from.getTypeChecker();
  const module = source && checker.getSymbolAtLocation(source);
  if (!source || !module) return [];

  const parser = new PropsParser(checker);
  const result: ComponentPropsDoc[] = [];
  for (const exported of checker.getExportsOfModule(module)) {
    const doc = parser.getComponentInfo(exported, source);
    // docgen reads any exported function that takes an object as a component;
    // components are PascalCase and hooks start with `use`, so a lowercase
    // helper like `formatHex` is not part of the API.
    if (!doc || !/^([A-Z]|use[A-Z])/.test(doc.displayName)) continue;
    if (result.some((other) => other.displayName === doc.displayName)) continue;
    const props: PropDoc[] = [];
    for (const prop of Object.values(doc.props) as ExtractedProp[]) {
      const description = describe(doc.displayName, prop);
      if (!belongsInTable(doc.displayName, prop, description)) continue;
      props.push({
        name: prop.name,
        type: formatType(prop),
        required: prop.required,
        defaultValue: prop.defaultValue?.value ?? null,
        description,
      });
    }
    result.push({ displayName: doc.displayName, props });
  }
  return result;
}

const cache = new Map<string, ComponentPropsDoc[]>();

export function getComponentProps(relFile: string): ComponentPropsDoc[] {
  const absPath = path.join(PROJECT_ROOT, relFile);
  const cached = cache.get(absPath);
  if (cached) return cached;
  const result = readComponentProps(getProgram(), absPath);
  cache.set(absPath, result);
  return result;
}

export type TypeFieldDoc = {
  name: string;
  type: string;
  required: boolean;
  description: string;
};

/** An object type a component's props refer to, such as `CommandItem`. */
export type ReferencedTypeDoc = {
  name: string;
  /** Repo-relative file that declares it. */
  file: string;
  fields: TypeFieldDoc[];
};

const typeCache = new Map<string, ReferencedTypeDoc[]>();

/** Object-shaped interfaces and type aliases declared in one source file. */
function objectTypeDeclarations(source: ts.SourceFile) {
  const found = new Map<string, ts.InterfaceDeclaration | ts.TypeLiteralNode>();
  for (const statement of source.statements) {
    if (ts.isInterfaceDeclaration(statement)) found.set(statement.name.text, statement);
    else if (ts.isTypeAliasDeclaration(statement) && ts.isTypeLiteralNode(statement.type)) {
      found.set(statement.name.text, statement.type);
    }
  }
  return found;
}

/** The repo's own files a source file imports from (not node_modules). */
function importedRepoFiles(source: ts.SourceFile, checker: ts.TypeChecker) {
  const files: ts.SourceFile[] = [];
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) continue;
    const specifier = statement.moduleSpecifier;
    if (!specifier) continue;
    const declaration = checker.getSymbolAtLocation(specifier)?.valueDeclaration;
    const file = declaration?.getSourceFile();
    if (file && !file.isDeclarationFile && !file.fileName.includes("node_modules")) files.push(file);
  }
  return files;
}

/**
 * The types a component's type parameters stand for when an app names none:
 * `SortableListItemData` for `SortableList`'s `items: TItem[]`.
 */
function typeParameterDefaults(source: ts.SourceFile): string[] {
  return source.statements
    .filter(ts.isFunctionDeclaration)
    .flatMap((statement) => statement.typeParameters ?? [])
    .flatMap((parameter) => parameter.default?.getText() ?? []);
}

function fieldsOf(
  node: ts.InterfaceDeclaration | ts.TypeLiteralNode,
  checker: ts.TypeChecker,
): TypeFieldDoc[] {
  const fields: TypeFieldDoc[] = [];
  for (const member of node.members) {
    if (!ts.isPropertySignature(member) && !ts.isMethodSignature(member)) continue;
    const symbol = member.name ? checker.getSymbolAtLocation(member.name) : undefined;
    const description = symbol
      ? ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim()
      : "";
    const type = ts.isPropertySignature(member)
      ? (member.type?.getText() ?? "unknown")
      : `(${member.parameters.map((p) => p.getText()).join(", ")}) => ${member.type?.getText() ?? "void"}`;
    fields.push({
      name: member.name.getText(),
      type: type.replace(/\s+/g, " "),
      required: !member.questionToken,
      description,
    });
  }
  return fields;
}

/**
 * The object types a component's props name, with their fields, so docs can
 * say what goes in `items: CommandItem[]`. Looks in the component file and the
 * repo files it imports, and follows types those fields name in turn, two
 * levels deep. Props types themselves and string unions are left out: the
 * props table covers the first, and the type column already spells out the
 * second.
 */
export function getReferencedTypes(relFile: string): ReferencedTypeDoc[] {
  const absPath = path.join(PROJECT_ROOT, relFile);
  const cached = typeCache.get(absPath);
  if (cached) return cached;

  const program = getProgram();
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(absPath);
  if (!source) return [];

  const declarations = new Map(objectTypeDeclarations(source));
  for (const file of importedRepoFiles(source, checker)) {
    for (const [name, node] of objectTypeDeclarations(file)) {
      if (!declarations.has(name)) declarations.set(name, node);
    }
  }

  const named = (text: string) =>
    [...declarations.keys()].filter(
      (name) => !name.endsWith("Props") && !name.endsWith("Messages") && new RegExp(`\\b${name}\\b`).test(text),
    );

  const propTypes = getComponentProps(relFile).flatMap((doc) => doc.props.map((prop) => prop.type));
  propTypes.push(...typeParameterDefaults(source));
  const result: ReferencedTypeDoc[] = [];
  const seen = new Set<string>();
  let frontier = named(propTypes.join(" "));
  for (let depth = 0; depth < 2 && frontier.length; depth++) {
    const next: string[] = [];
    for (const name of frontier) {
      if (seen.has(name)) continue;
      seen.add(name);
      const node = declarations.get(name);
      if (!node) continue;
      const fields = fieldsOf(node, checker);
      if (!fields.length) continue;
      const file = path.relative(PROJECT_ROOT, node.getSourceFile().fileName);
      result.push({ name, file, fields });
      next.push(...named(fields.map((field) => field.type).join(" ")));
    }
    frontier = next;
  }
  typeCache.set(absPath, result);
  return result;
}
