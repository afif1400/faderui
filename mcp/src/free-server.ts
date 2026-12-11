import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  getEntry,
  getIndex,
  getMarkdown,
  installCommand,
  installSlugs,
  PACKAGE_MANAGERS,
  resolveRegistryUrl,
  type IndexComponent,
  type PackageManager,
  type RegistryEnv,
  type RegistryIndex,
} from "./registry.js";
import { searchComponents } from "./search.js";

export type FreeEnv = RegistryEnv;

const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

const error = (message: string) => ({
  isError: true,
  content: [{ type: "text" as const, text: message }],
});

/** What list and search return per catalog item. */
function summary(c: IndexComponent) {
  return {
    slug: c.slug,
    name: c.name,
    category: c.category,
    description: c.description,
    install_slugs: c.install_slugs ?? [c.slug],
  };
}

/** Find a catalog item by its canonical slug or any listed install slug. */
function findPage(index: RegistryIndex, slug: string) {
  return index.components.find((c) => c.slug === slug) ?? installSlugs(index).get(slug);
}

const V1_CATEGORIES = ["components", "micro-interactions", "sounds"] as const;
const LAYER_CSS_IMPORT = '@import "@ui-sdk/core/layer.css";';
const SLUG_DESCRIPTION = "Install slug from list_components or search_components, for example 'button', 'dialog', 'select' or 'copy-button'.";

export function createFreeServer(env: FreeEnv) {
  const baseUrl = resolveRegistryUrl(env);
  const themeItemUrl = `${baseUrl}/r/theme.json`;
  const themeCssUrl = `${baseUrl}/theme.css`;
  const server = new McpServer({ name: "Fader UI", version: "1.0.0" });

  server.registerTool(
    "list_components",
    {
      description:
        "Returns every Fader UI web item (React and Next.js) with its slug, category, short description and install slugs. Pass a category to narrow the list.",
      inputSchema: {
        category: z.enum(V1_CATEGORIES).optional().describe("Only return items in this category."),
      },
    },
    async ({ category }) => {
      try {
        const index = await getIndex(env);
        const components = category
          ? index.components.filter((c) => c.category === category)
          : index.components;
        return json(components.map(summary));
      } catch (e) {
        return error(`Failed to list components: ${(e as Error).message}`);
      }
    },
  );

  server.registerTool(
    "search_components",
    {
      description:
        "Finds Fader UI components, micro-interactions, or sounds for a need, such as 'dialog', 'select', 'toast' or 'copy button'. A result has to match all the words. Matches on the name, slug or a keyword come first; the description is only searched when no name or keyword fits. Results include install_slugs.",
      inputSchema: {
        query: z.string().describe("Words for the item you want, for example 'dialog', 'select' or 'toast'."),
      },
    },
    async ({ query }) => {
      try {
        const index = await getIndex(env);
        return json(searchComponents(index.components, query).map(summary));
      } catch (e) {
        return error(`Search failed: ${(e as Error).message}`);
      }
    },
  );

  server.registerTool(
    "get_component_docs",
    {
      description:
        "Returns the docs page for a Fader UI component, micro-interaction, or sound as Markdown. It covers the install command and dependencies, a usage example, a props table (type, default, description), referenced data types, when to pick it, accessibility notes and an FAQ. Call it before you write code with the component.",
      inputSchema: {
        slug: z.string().describe(SLUG_DESCRIPTION),
      },
    },
    async ({ slug }) => {
      try {
        return { content: [{ type: "text" as const, text: await getMarkdown(env, slug) }] };
      } catch (e) {
        return error(
          `No docs for "${slug}": ${(e as Error).message}. Use search_components to find a valid slug.`,
        );
      }
    },
  );

  server.registerTool(
    "get_component",
    {
      description:
        "Returns the source of a Fader UI component, micro-interaction, or sound: its description, npm dependencies, install command, and each file with its path and contents. Use it when you copy the files in by hand. For props and usage, call get_component_docs.",
      inputSchema: {
        slug: z.string().describe(SLUG_DESCRIPTION),
      },
    },
    async ({ slug }) => {
      try {
        const [entry, index] = await Promise.all([getEntry(env, slug), getIndex(env)]);
        const page = findPage(index, slug);
        const slugs = page?.install_slugs ?? [entry.slug];
        const installable = slugs.includes(entry.slug);
        return json({
          slug: entry.slug,
          name: entry.name,
          description: entry.description,
          category: entry.category,
          page_url: entry.page_url,
          docs: `Call get_component_docs with "${entry.slug}" for props, types and usage.`,
          dependencies: entry.dependencies,
          install: installable
            ? installCommand(entry.slug, "bun")
            : slugs.map((s) => installCommand(s, "bun")),
          theme: `Uses Fader UI theme tokens? The shadcn install adds them; for a hand copy, run \`npx shadcn@latest add ${themeItemUrl}\` or paste ${themeCssUrl} once.`,
          files: entry.files.map((f) => ({
            path: f.path,
            type: f.type,
            content: f.content,
          })),
        });
      } catch (e) {
        return error(`Could not load item "${slug}": ${(e as Error).message}`);
      }
    },
  );

  server.registerTool(
    "get_install_command",
    {
      description:
        "Returns the shadcn CLI command that installs a Fader UI item with bun, npm, pnpm or yarn. The slug is checked against the live catalog first; if it is unknown, you get the install slugs of up to five similar items.",
      inputSchema: {
        slug: z.string().describe(SLUG_DESCRIPTION),
        packageManager: z
          .enum(["npm", "pnpm", "yarn", "bun"])
          .default("npm")
          .describe("Package manager. Defaults to npm."),
      },
    },
    async ({ slug, packageManager }) => {
      const pm = packageManager as PackageManager;
      try {
        const index = await getIndex(env);
        const valid = installSlugs(index);
        if (valid.has(slug)) {
          return json({
            slug,
            packageManager: pm,
            command: installCommand(slug, pm, baseUrl),
            all: PACKAGE_MANAGERS.map((p) => ({ packageManager: p, command: installCommand(slug, p, baseUrl) })),
          });
        }
        const suggestions = searchComponents(index.components, slug.replace(/-/g, " ")).slice(0, 5);
        return error(
          `"${slug}" is not a Fader UI install slug.${
            suggestions.length
              ? ` Closest: ${suggestions.flatMap((c) => c.install_slugs ?? [c.slug]).join(", ")}.`
              : ""
          } Use search_components to find one.`,
        );
      } catch (e) {
        return error(`Could not check "${slug}": ${(e as Error).message}`);
      }
    },
  );

  server.registerTool(
    "get_setup",
    {
      description:
        "Lists what a project must have before Fader UI components work in it: React 19, Tailwind CSS v4, @ui-sdk/core + @ui-sdk/react, motion, and the shadcn CLI. It also explains how to add the Fader UI theme tokens and the @ui-sdk/core/layer.css import. Call it once per project before installing the first component.",
      inputSchema: {},
    },
    async () => {
      try {
        const index = await getIndex(env);
        return json({
          requirements: [
            "React 19",
            "Tailwind CSS v4",
            "@ui-sdk/core and @ui-sdk/react (installed with UI SDK components)",
            "motion (installed with animated components)",
          ],
          summary: index.setup,
          with_shadcn: {
            steps: [
              "No components.json in the project? Run `npx shadcn@latest init` first, one time.",
              `Add \`${LAYER_CSS_IMPORT}\` as the first line of your global stylesheet (above \`@import "tailwindcss";\`) when using UI SDK components.`,
              `Add an item with \`npx shadcn@latest add ${baseUrl}/r/<install_slug>.json\` (works with no components.json registry setup). The command copies its files, installs its npm packages, and adds the theme tokens when the item uses them.`,
              `To add the theme tokens up front: \`npx shadcn@latest add ${themeItemUrl}\`. Existing colors are left as they are.`,
            ],
          },
          without_shadcn: {
            steps: [
              `Add \`${LAYER_CSS_IMPORT}\` above \`@import "tailwindcss";\`, then paste ${themeCssUrl} into globals.css one time.`,
              "Take the files that get_component returns, copy them to the same paths, then install the npm packages it lists.",
            ],
          },
          docs: `${baseUrl}/docs/theme`,
          agent_guide: `${baseUrl}/docs/ai-agents.md`,
        });
      } catch (e) {
        return error(`Could not load setup: ${(e as Error).message}`);
      }
    },
  );

  return server;
}
