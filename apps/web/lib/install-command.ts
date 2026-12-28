import { SITE_URL } from "@/lib/site";

// `shadcn@latest`, not a cached older CLI that may not know `@components/`
// targets. npm first: it is what most visitors have.
const RUNNERS = {
  npm: "npx shadcn@latest add",
  pnpm: "pnpm dlx shadcn@latest add",
  yarn: "yarn dlx shadcn@latest add",
  bun: "bunx --bun shadcn@latest add",
} as const;
const ADDERS = { npm: "npm i", pnpm: "pnpm add", yarn: "yarn add", bun: "bun add" } as const;

export type PackageManager = keyof typeof RUNNERS;
export const PACKAGE_MANAGERS = Object.keys(RUNNERS) as PackageManager[];

/**
 * An install command in two parts, so the item's own name can stand out. The
 * registry URL works with no setup; `@faderui/<slug>` needs a `registries` entry
 * in components.json until the shadcn directory lists it.
 */
export function installCommandParts(slug: string, manager: PackageManager = "npm") {
  return { start: `${RUNNERS[manager]} ${SITE_URL}/r/`, name: `${slug}.json` };
}

/** The shadcn command that adds one item. */
export function installCommand(slug: string, manager?: PackageManager) {
  const { start, name } = installCommandParts(slug, manager);
  return start + name;
}

/** The command that adds npm packages. */
export function packagesCommand(names: string[], manager: PackageManager) {
  return `${ADDERS[manager]} ${names.join(" ")}`;
}
