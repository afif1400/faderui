import pkg from "../package.json";

/** UI SDK is a beta, so an install gets the exact versions the components are built on. */
const versions: Record<string, string> = pkg.dependencies;

/** Goes first in the app's global stylesheet: the shadcn CLI can only add an import after Tailwind's. */
export const UI_SDK_LAYER_IMPORT = '@import "@ui-sdk/core/layer.css";';

export const UI_SDK_LAYER_NOTE = `It is built on UI SDK: add \`${UI_SDK_LAYER_IMPORT}\` as the first line of your global stylesheet, above Tailwind.`;

export const usesUiSdk = (dependencies: string[]) => dependencies.some((dep) => dep.startsWith("@ui-sdk/"));

/**
 * Package names as an install receives them. Every UI SDK package carries
 * its pinned version, and `@ui-sdk/core` is always among them because the
 * layer import above reads from it.
 */
export function installDependencies(external: string[]): string[] {
  if (!usesUiSdk(external)) return external;
  const names = new Set([...external, "@ui-sdk/core"]);
  return Array.from(names, (dep) => (dep.startsWith("@ui-sdk/") ? `${dep}@${versions[dep]}` : dep)).sort();
}
