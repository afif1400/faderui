import { MCP_ENDPOINT, SITE_URL } from "@/lib/site";
import { THEME_CSS } from "@/lib/theme-css";
import { UI_SDK_LAYER_IMPORT } from "@/lib/ui-sdk-install";

const guides = {
  "getting-started": {
    title: "Getting started",
    description:
      "Set up Fader UI in a React 19 and Tailwind CSS v4 project: prerequisites, the required UI SDK CSS layer, shadcn CLI installs, and optional Web Audio sounds.",
    body: `Fader UI ships as copy-paste TypeScript source built on Vercel Labs' UI SDK, Motion, and Tailwind CSS v4. Add one CSS layer line once, then install only the components, micro-interactions, and sounds you need.

## Prerequisites

Fader UI targets modern React and Tailwind CSS v4 projects—Next.js, Vite, or TanStack Start—initialized with shadcn:

- **React 19:** Components use React 19 refs and concurrent rendering with zero legacy wrappers.
- **Tailwind CSS v4:** Theme tokens and cascade layers rely on Tailwind v4's CSS-first configuration.
- **shadcn initialized:** Run \`npx shadcn@latest init\` once so your project has \`components.json\`, CSS tokens, and path aliases.

\`\`\`bash
# Next.js or Vite with React 19 and Tailwind CSS v4
npx shadcn@latest init
\`\`\`

## Add the UI SDK CSS layer (required)

Put \`${UI_SDK_LAYER_IMPORT}\` on the very first line of your global stylesheet (\`globals.css\`), **above** \`@import "tailwindcss";\`:

\`\`\`css
${UI_SDK_LAYER_IMPORT}
@import "tailwindcss";
\`\`\`

**Why this line has to come first:** \`@ui-sdk/core/layer.css\` declares the \`ui-sdk\` cascade layer so UI SDK's base popup and overlay rules stay underneath Tailwind's utilities. If it is missing or placed below Tailwind, popups, dialogs, menus, and overlays will not style or layer reliably. Because the shadcn CLI can only append imports after Tailwind, add this line once by hand.

Components that use Fader UI's extra color or surface tokens pull in the theme item automatically on install. To configure custom colors up front, see [Theme setup](${SITE_URL}/docs/theme.md).

## Install components

Every component installs directly into your project with its own TypeScript source, motion helpers (\`lib/ease.ts\`), and pinned \`@ui-sdk/*\` packages.

### Option 1: Direct URL (zero config)

Works right away without editing \`components.json\`:

\`\`\`bash
npx shadcn@latest add ${SITE_URL}/r/button.json
\`\`\`

### Option 2: Add the @faderui namespace

Register the namespace once in \`components.json\` to install components, micro-interactions, and sounds with short slugs:

\`\`\`json
{
  "registries": {
    "@faderui": "${SITE_URL}/r/{name}.json"
  }
}
\`\`\`

Then add any item by slug:

\`\`\`bash
npx shadcn@latest add @faderui/button
\`\`\`

## Optional tactile UI sounds

Fader UI includes zero-dependency Web Audio sound presets synthesized in the browser—no MP3 or WAV files to bundle or fetch. Sound is always opt-in and respects global mute controls.

\`\`\`bash
npx shadcn@latest add ${SITE_URL}/r/click.json
\`\`\`

\`\`\`tsx
import { SoundProvider, useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";

function SaveButton() {
  const playClick = useSound(clickSound);
  return <button onClick={() => playClick()}>Save changes</button>;
}

export function App() {
  return (
    <SoundProvider enabled volume={0.8}>
      <SaveButton />
    </SoundProvider>
  );
}
\`\`\`

## Where to go next

- [AI agents & MCP](${SITE_URL}/docs/ai-agents.md): Connect the MCP server, inspect live \`createAgent()\` snapshots, or point coding agents at \`llms.txt\`.
- [Theme setup](${SITE_URL}/docs/theme.md): Install Fader UI's semantic tokens via shadcn or plain CSS, and customize your palette.
- [Motion guide](${SITE_URL}/docs/motion-patterns.md): Shared springs, timing ranges, recipes, and reduced-motion design rules.
- [Components](${SITE_URL}/components): Try every animated component, micro-interaction, and sound live before copying its source.`,
  },
  "motion-patterns": {
    title: "Motion guide",
    description:
      "When to animate in a React interface, which Fader UI motion token to use, how long it should take, and what reduced motion keeps.",
    body: `## Ask these before anything moves

Most motion choices are settled before you pick a duration or a spring.

1. **How often is it seen?** Something people do over and over should respond almost at once. Keep the showier motion for things they see now and then.
2. **What is it for?** Good reasons to move: to show where something went, to confirm a press, to show a state, or to soften a change. Looking nice is not a reason by itself.
3. **Which curve fits?** Entrances get ease-out, things moving on screen get ease-in-out, progress is linear, and gestures use springs.
4. **What stays without motion?** With reduced motion, opacity and color changes stay because they carry meaning; travel, scale, parallax and overshoot go.

## Motion tokens

Pick a token for what the motion is for, so components feel like a set.

- \`EASE_OUT\`: for things appearing or leaving. They react at once, then come to rest gently.
- \`EASE_IN_OUT\`: for things already on screen that move from one place to another.
- \`SPRING_PRESS\`: quick feedback with some weight, for buttons and anything else you press.
- \`SPRING_LAYOUT\`: for shared surfaces and indicators that travel from one place to another.

## Timing

How long a motion takes depends on how big the thing is, how far it travels and how often people see it. Treat these ranges as a place to start.

| Interaction | Range | Feel |
| --- | --- | --- |
| Press feedback | 100–160ms | Answers the finger at once |
| Tooltip or popover | 125–200ms | Fast, growing out of its trigger |
| Dropdown or select | 150–250ms | Open before anyone has to wait |
| Modal or drawer | 200–500ms | Long enough to show where it came from |
| Marketing demo | Flexible | Easy to follow beats fast |

Most interface motion should finish in under 300ms. Go longer only for demos that teach, deliberate gestures and big changes of layout.

## Recipes

### Press feedback

Show the press before the action is done: a small scale, right away. Big scale changes and slow bounces back make the interface feel late.

\`\`\`tsx
const reduce = useReducedMotion();

<motion.button
  whileTap={reduce ? undefined : { scale: 0.97 }}
  transition={SPRING_PRESS}
>
  Continue
</motion.button>
\`\`\`

### Icons that act out their action

Make the icon do what it means: a bell swings on its hinge, a download arrow falls into its tray. Run hover motion only where the pointer can hover and reduced motion is off, since touch screens and some readers should not get it.

### Content reveal

Bring in one surface that matters with a short rise and a little blur. It should be done before the eye lands on it, so nobody watches it arrive.

### Layout continuity

The surface stays on screen while its size changes. Change the shape first; the label comes after, once there is room for it.

### Content swap

When a small view changes, the old content should go quicker than the new one comes in. Move things a few pixels at most, because a long slide reads as a page change.

## Accessibility

Treat reduced motion as one of the states you design. What stays: opacity, color and state changes that happen at once. What goes: parallax, big transforms, repeated scaling and spring overshoot.

\`\`\`tsx
const reduce = useReducedMotion();

const hidden = {
  opacity: 0,
  transform: reduce ? "none" : "translateY(8px)",
};

const visible = {
  opacity: 1,
  transform: "translateY(0px)",
};
\`\`\``,
  },
  "ai-agents": {
    title: "AI agents",
    description:
      "How coding agents use Fader UI: an agent skill, an MCP server, and static endpoints such as llms.txt, the JSON registry and raw source files.",
    body: `## Agent skill

The skill tells a coding agent to check the Fader UI registry first and use a component that already exists, rather than writing its own animated widget.

\`\`\`bash
npx skills add afif1400/faderui --skill faderui
\`\`\`

Or point any agent straight at \`${SITE_URL}/skill.md\`.

## MCP server

The Fader UI MCP server lets an agent look components up and install them itself. Its address is \`${MCP_ENDPOINT}\`.

\`\`\`bash
# Claude Code
claude mcp add --transport http faderui ${MCP_ENDPOINT}

# Codex
codex mcp add faderui --url ${MCP_ENDPOINT}

# Amp
amp mcp add faderui ${MCP_ENDPOINT}

# Gemini CLI
gemini mcp add --transport http faderui ${MCP_ENDPOINT}
\`\`\`

One click: [Add to Cursor](cursor://anysphere.cursor-deeplink/mcp/install?name=faderui&config=${encodeURIComponent(btoa(JSON.stringify({ url: MCP_ENDPOINT })))}) or [Add to VS Code](vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: "faderui", type: "http", url: MCP_ENDPOINT }))}).

Manual configuration:

\`\`\`json
{
  "mcpServers": {
    "faderui": {
      "type": "http",
      "url": "${MCP_ENDPOINT}"
    }
  }
}
\`\`\`

Windsurf names the field \`serverUrl\` instead of \`url\`, in \`~/.codeium/windsurf/mcp_config.json\`:

\`\`\`json
{
  "mcpServers": {
    "faderui": {
      "serverUrl": "${MCP_ENDPOINT}"
    }
  }
}
\`\`\`

The server's tools are \`get_setup\` (what a new project needs, and the theme tokens), \`list_components\`, \`search_components\`, \`get_component_docs\` (props, types and usage as Markdown), \`get_component\` (the source files) and \`get_install_command\` (which checks the slug first).

## WebMCP

An agent that drives a browser tab can ask the page through tools instead of scraping it. [WebMCP](https://webmachinelearning.github.io/webmcp/) is a W3C Community Group draft that Chrome and Edge are trying out; in a browser that has it, each page of this site adds read-only tools to \`document.modelContext\`. In other browsers, nothing extra loads.

| Tool | Returns |
| --- | --- |
| \`search_components\` | Components matching a query, with install slugs and doc links |
| \`get_component_docs\` | One component's docs as Markdown, by page or install slug |
| \`get_install_command\` | The shadcn command for npm, pnpm, yarn or bun |
| \`read_page\` | The open page as Markdown |

Each returns JSON with \`ok\` and either \`data\` or an \`error\` with a code and a hint.

An agent that only fetches can follow links instead. Each page links to a Markdown copy of itself, and the Link header on the home page names \`/llms.txt\`, the API catalog (\`/.well-known/api-catalog\`) and the agent skill index (\`/.well-known/agent-skills/index.json\`).

## Endpoints

| Endpoint | Purpose |
| --- | --- |
| \`/llms.txt\` | A Markdown index of the site, following llmstxt.org |
| \`/r\` | Every component, listed as JSON |
| \`/r/{slug}\` | One component as JSON: its files, dependencies and source |
| \`/registry.json\` | The catalog in the format shadcn's directory reads |
| \`/r/{slug}.json\` | A shadcn install item, with the file contents inline |
| \`/r/{slug}/raw\` | The source as plain text |
| \`/{category}/{slug}.md\` | A component's docs page in Markdown |

## Agent flow

Four calls, then an install. A component brings all of its files with it; there is no Fader UI package to add.

1. Read the list at \`${SITE_URL}/r\`.
2. Pick the entry whose name and description fit the task best.
3. Read \`${SITE_URL}/r/{slug}\` to get its source, files and dependencies.
4. Save each file at the path the response gives it.
5. Add the npm packages the response lists.

## shadcn flow

\`\`\`bash
# Direct registry URL (zero config)
npx shadcn@latest add ${SITE_URL}/r/button.json

# Registry namespace, once @faderui is in your components.json
npx shadcn@latest add @faderui/button
\`\`\`

## Entry shape

An entry has the slug, name, description and category, links to the docs, the npm packages it needs, and each source file the install writes. Internal helpers such as \`@/lib/utils\` come inline as files of their own, so the agent does not have to chase imports.`,
  },
  theme: {
    title: "Theme setup",
    description:
      "Set up the tokens that Fader UI components take their colors from: add them through shadcn, or paste the theme CSS into globals.css. You do it once.",
    body: `Components take their colors from Tailwind CSS v4 and the semantic tokens shadcn uses (\`bg-background\`, \`text-muted-foreground\`, \`border-border\`), plus a few that Fader UI adds. Once a project has them, any component you add looks right. You do this once.

## Option 1: shadcn (recommended)

Projects that use shadcn have the base colors already. On top of those, Fader UI adds \`fader-accent\`, \`border-strong\`, \`success\`, \`warning\` and \`neon\` colors, the \`glass\`, \`glass-strong\`, \`glass-thin\`, \`press\`, \`scrollbar-hide\` and mask utilities, its \`ease-fader-*\` curves, and the marquee and shimmer animations—without overwriting your shadcn \`accent\` color or Tailwind \`ease-*\` defaults. A component that needs any of them depends on the theme item, so \`npx shadcn@latest add ${SITE_URL}/r/<slug>.json\` brings them along. To have them all from the start, run this command. Your existing colors are left as they are:

\`\`\`bash
npx shadcn@latest add ${SITE_URL}/r/theme.json
\`\`\`

## Option 2: plain CSS

Without shadcn, put this in \`globals.css\` right after \`@import "tailwindcss";\`. The file holds the base tokens, Fader UI's own, the animations and the utilities components rely on. The same file is served at ${SITE_URL}/theme.css.

\`\`\`css
${THEME_CSS.trim()}
\`\`\`

## Use your own colors

Edit the token values, or pick colors on the [themes page](${SITE_URL}/themes) and copy the CSS it gives you. Components only read the tokens, so a change there reaches all of them.`,
  },
} as const;

export type GuideSlug = keyof typeof guides;

export const GUIDE_SLUGS = Object.keys(guides) as GuideSlug[];

export function buildGuideMarkdown(slug: string) {
  const guide = guides[slug as GuideSlug];
  if (!guide) return null;

  const documentation = `${SITE_URL}/docs/${slug}`;
  const markdown = `${documentation}.md`;
  const lines = [
    "---",
    `title: ${JSON.stringify(guide.title)}`,
    `description: ${JSON.stringify(guide.description)}`,
    `documentation: ${JSON.stringify(documentation)}`,
    `markdown: ${JSON.stringify(markdown)}`,
    "---",
    "",
    `# ${guide.title}`,
    "",
    `> ${guide.description}`,
    "",
    guide.body,
    "",
  ];

  return lines.join("\n");
}
