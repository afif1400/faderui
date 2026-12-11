import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  getProEntry,
  getProCatalog,
  getProMobileComponents,
  PRO_PACKAGE_MANAGERS,
  proInstallCommand,
  proRegistrySetup,
  type ProCatalogItem,
  type ProPackageManager,
} from "./pro-registry.js";

type ProEnv = {
  REGISTRY_URL?: string;
  PRO_REGISTRY_URL?: string;
};

const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

const error = (message: string) => ({
  isError: true,
  content: [{ type: "text" as const, text: message }],
});

function score(item: ProCatalogItem, query: string) {
  const normalized = query.toLowerCase();
  const name = item.name.toLowerCase();
  const title = item.title.toLowerCase();
  if (name === normalized || title === normalized) return 100;
  if (name.includes(normalized) || title.includes(normalized)) return 60;
  if (item.description.toLowerCase().includes(normalized)) return 30;
  return 0;
}

function summary(item: ProCatalogItem) {
  return {
    slug: item.name,
    name: item.title,
    description: item.description,
    platform: item.platform,
  };
}

/** Matches a search term against a mobile item's name, slug, kind and text. */
function matchesMobile(
  item: { slug: string; name: string; description: string; kind: string },
  query: string,
) {
  const normalized = query.toLowerCase();
  return [item.slug, item.name, item.description, item.kind].some((field) =>
    field.toLowerCase().includes(normalized),
  );
}

export function createProServer(env: ProEnv, authorization: string) {
  const server = new McpServer({
    name: "Fader UI Pro",
    version: "1.0.0",
  });

  server.registerTool(
    "list_components",
    {
      description:
        "Returns the Fader UI Pro blocks and components this license can install.",
      inputSchema: {},
    },
    async () => {
      try {
        const items = await getProCatalog(env, authorization);
        return json(items.map(summary));
      } catch (cause) {
        return error(
          `Failed to list Fader UI Pro components: ${(cause as Error).message}`,
        );
      }
    },
  );

  server.registerTool(
    "search_components",
    {
      description:
        "Looks through the Fader UI Pro blocks and components this license can install, matching on name, slug and description. Best matches come first.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .describe("What to look for, for example 'hero', 'pricing' or 'social proof'."),
      },
    },
    async ({ query }) => {
      try {
        const items = await getProCatalog(env, authorization);
        const matches = items
          .map((item) => ({ item, relevance: score(item, query) }))
          .filter(({ relevance }) => relevance > 0)
          .sort((a, b) => b.relevance - a.relevance)
          .map(({ item }) => summary(item));
        return json(matches);
      } catch (cause) {
        return error(
          `Failed to search Fader UI Pro components: ${(cause as Error).message}`,
        );
      }
    },
  );

  server.registerTool(
    "list_mobile_components",
    {
      description:
        "Returns the Fader UI Pro React Native blocks, screens and templates in this license, for Expo and React Native apps. To install one, pass its install slug (native-<slug>) to get_component or get_install_command. Only Mobile and Web + Mobile licenses have these.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .optional()
          .describe("Words to narrow the list, for example 'login', 'paywall' or 'tab bar'."),
        kind: z
          .enum(["block", "screen", "template"])
          .optional()
          .describe("Only return one kind: block, screen (a whole screen) or template (a starter app)."),
      },
    },
    async ({ query, kind }) => {
      try {
        const components = await getProMobileComponents(env, authorization);
        if (components.length === 0) {
          return error(
            "No mobile items in this license. The React Native blocks and screens come with the Mobile and Web + Mobile licenses.",
          );
        }
        return json(
          components
            .filter((item) => !kind || item.kind === kind)
            .filter((item) => !query || matchesMobile(item, query))
            .map((item) => ({
              slug: item.install_slug,
              name: item.name,
              description: item.description,
              kind: item.kind,
              page: item.page_url,
              expoSdk: item.expo_sdk,
            })),
        );
      } catch (cause) {
        return error(
          `Failed to list Fader UI Pro mobile components: ${(cause as Error).message}`,
        );
      }
    },
  );

  server.registerTool(
    "get_component",
    {
      description:
        "Returns one Fader UI Pro item from this license: its dependencies, install command, registry setup and full source files. Copy or adapt the files into the current project.",
      inputSchema: {
        slug: z
          .string()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
          .describe("A slug exactly as list_components or search_components gave it."),
      },
    },
    async ({ slug }) => {
      try {
        const item = await getProEntry(env, authorization, slug);
        return json({
          slug: item.name,
          name: item.title,
          description: item.description,
          dependencies: item.dependencies,
          registryDependencies: item.registryDependencies,
          install: proInstallCommand(item.name, "bun"),
          requiredRegistries: proRegistrySetup(env),
          files: item.files.map((file) => ({
            path: file.path,
            target: file.target,
            type: file.type,
            content: file.content,
          })),
        });
      } catch (cause) {
        return error(
          `Could not load Fader UI Pro component "${slug}": ${(cause as Error).message}`,
        );
      }
    },
  );

  server.registerTool(
    "get_install_command",
    {
      description:
        "Returns the shadcn CLI command for a Fader UI Pro item, with the registry entry components.json needs so the CLI can sign in to the Pro registry.",
      inputSchema: {
        slug: z
          .string()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
          .describe("A slug exactly as list_components or search_components gave it."),
        packageManager: z
          .enum(["bun", "npm", "pnpm", "yarn"])
          .default("bun")
          .describe("Package manager. Defaults to bun."),
      },
    },
    async ({ slug, packageManager }) => {
      try {
        // Verify the slug and entitlement before returning an install command.
        const item = await getProEntry(env, authorization, slug);
        const pm = packageManager as ProPackageManager;
        return json({
          slug: item.name,
          packageManager: pm,
          command: proInstallCommand(item.name, pm),
          all: PRO_PACKAGE_MANAGERS.map((manager) => ({
            packageManager: manager,
            command: proInstallCommand(item.name, manager),
          })),
          requiredEnvironmentVariable: "FADERUI_PRO_TOKEN",
          requiredRegistries: proRegistrySetup(env),
        });
      } catch (cause) {
        return error(
          `Could not create an install command for "${slug}": ${(cause as Error).message}`,
        );
      }
    },
  );

  return server;
}
