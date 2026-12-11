---
name: faderui-pro
description: Pick, read, install and put together licensed Fader UI Pro React blocks, using the signed-in Pro MCP server or the private shadcn registry. Use it to build or improve a landing page with Fader UI Pro, to install @faderui-pro items, to choose page sections (heroes, features, pricing, social proof, calls to action, navigation, footers and the like), or to adapt Pro source already installed in a React or Next.js app.
---

# Fader UI Pro

> Not active. No Pro tier exists yet. `<PRO_REGISTRY_URL>` and `<MCP_URL>` are placeholders, and the MCP server answers 404 on Pro routes until Pro is configured.

What the customer's license can install right now, according to the live Pro catalog, is the only list that counts. Look items up at run time, install just the blocks this project needs, and then fit their source into the app.

## Choose an access path

How to connect is described in the [agent access documentation](<PRO_REGISTRY_URL>/components/agents).

- **MCP:** Connect to `<MCP_URL>/pro/mcp` with a signed-in session. Clients that support OAuth show Fader UI's approval page, and the user types their license key there. Clients that let you set headers can send a bearer token instead. When the MCP connection works, the agent's shell needs no token of its own.
- **Direct registry or shadcn CLI:** See the [installation documentation](<PRO_REGISTRY_URL>/components/installation). On this path the shell running the command must have `FADERUI_PRO_TOKEN` set, and namespaced CLI commands need the private registry in `components.json`.

If a signed-in MCP connection is there, use it. A shell with no token is not a reason to switch to the token path.

## Protect access

- Only direct registry requests and CLI installs need `FADERUI_PRO_TOKEN`. MCP calls on a signed-in connection do not.
- Do not print the token, paste it anywhere, commit it, or put it in a source file.
- If the user pastes a token into the chat, do not use it. With OAuth, the key is typed only on Fader UI's approval page.
- When MCP sign-in is missing or has expired, use the client's own sign-in flow. Do not pull its stored OAuth credentials out for use in shell commands.
- On the direct registry path with no token set, ask the user to set it up. Do not swap the Pro block they asked for with something that looks similar.
- When the live catalog cannot be reached, do not pass off slugs you remember, read in docs, or guessed from local files as the current catalog.
- A `401` means sign-in is needed again on the path you chose. A `404` means the install slug is out of date or wrong; load the catalog again.

On the direct registry path only, this checks that a token is set without showing it:

```bash
test -n "$FADERUI_PRO_TOKEN" && echo "Fader UI Pro token is configured"
```

## Configure the registries (direct CLI only)

Source that came from MCP needs no private registry setup.

Read the project's `components.json` before you change it, and keep its aliases and other settings. Pro blocks can rely on free Fader UI parts, so both namespaces must be present:

```jsonc
{
  "registries": {
    "@faderui": "http://localhost:3000/r/{name}.json",
    "@faderui-pro": {
      "url": "<PRO_REGISTRY_URL>/r/{name}.json",
      "headers": {
        "Authorization": "Bearer ${FADERUI_PRO_TOKEN}"
      }
    }
  }
}
```

Add these entries to the file that is there; do not overwrite it. Leave secret files alone unless the user asks you to create or change one.

## Workflow

### 1. Understand the project

Look through the app before you pick any block. Note:

- the framework and the package manager
- which page or section the user wants
- the fonts, theme tokens, spacing and layout shell already in use
- which blocks are installed already
- the states, data and interactions the section must support

Pick blocks that work together as one page, not one at a time in isolation.

### 2. Fetch the live catalog

**MCP:** On the Pro connection, call `list_components` or `search_components`, and take the slug exactly as the response gives it. Follow the tool schemas the client shows you now.

**Direct registry:** Load the registry with the token rather than going by slugs from memory:

```bash
curl -fsS \
  -H "Authorization: Bearer ${FADERUI_PRO_TOKEN}" \
  <PRO_REGISTRY_URL>/r/registry.json
```

Pick from `items[].name` and nothing else. That list holds every Pro block and component the license can install today.

When you need to browse more widely, load the grouped index:

```bash
curl -fsS \
  -H "Authorization: Bearer ${FADERUI_PRO_TOKEN}" \
  <PRO_REGISTRY_URL>/r
```

Match the request against item names and descriptions. Never make up an install slug or cut one short.

### 3. Select intentionally

Turn the brief into the fewest sections that do the job. A landing page often takes one item from each family that applies:

1. navbar
2. hero
3. trust or social proof
4. features or content
5. pricing, if the product has plans
6. CTA
7. footer

Install the whole catalog only when the user says so. Do not mix blocks whose looks clash. Keep what makes each chosen block stand out, and line up the type, spacing and theme tokens they share across the page.

The Pro MCP catalog lists the installable items from `/r/registry.json`. Full standalone templates are delivered another way: follow the entitlement and download steps documented for that template, and do not invent an `@faderui-pro` command for it.

### 4. Inspect before installing

**MCP:** Call `get_component` with the slug you chose. Go through all of its source files, their targets, the package and registry dependencies, the props and the named exports.

**Direct registry:** Look at each chosen item with the CLI:

```bash
npx shadcn@latest view @faderui-pro/<slug>
```

Or with the runner the project uses:

```bash
pnpm dlx shadcn@latest view @faderui-pro/<slug>
bunx --bun shadcn@latest view @faderui-pro/<slug>
```

If viewing an item gives `404`, load the catalog again. If it gives `401`, sign in again on the path you are using.

### 5. Install the selected source

**MCP:** Install all of the source `get_component` returned:

- Place each file at the matching project path and use the project's aliases. Write nothing outside the project.
- Diff against files that already exist before you write. Keep shared helpers and any changes the user made.
- Install the package dependencies the project lacks with its own package manager.
- Resolve registry dependencies, including indirect ones: get licensed Pro dependencies through the Pro MCP server, and free ones through the public MCP server or registry.
- If source files or dependency details are missing, fetch them before you go on. Do not rebuild a component the user asked for from memory.

The `install` and `requiredRegistries` fields, like `get_install_command`, are for the separate shadcn CLI path. You do not need the private registry set up to use source MCP returned. Signing in to MCP with OAuth does not sign in a shadcn process you start on your own.

**Direct registry:** Install through the namespace you configured:

```bash
npx shadcn@latest add @faderui-pro/<slug>
```

The registry can pull in free `@faderui` dependencies for you. Use the dependencies and helpers it installs; do not copy or rewrite them.

### 6. Compose and adapt

Read each file the install wrote before you use it. Then:

- import its named exports from where they were installed
- wire in the real text, links, images and data
- keep its accessibility and reduced-motion handling working
- use the semantic theme tokens the project already has
- reach for `className` and composition first when you change the layout
- edit a block's internals only when the product truly needs it
- do all of the work inside the user's project

If the installed block already uses a free Fader UI primitive, do not write a new low-level motion primitive to replace it.

### 7. Verify

Run the project's typecheck and lint. Open the changed route at desktop and phone widths, try its interactions and its reduced-motion behavior, and make sure nothing overflows and no hydration error appears.

Tell the user which Pro slugs you installed and which files you changed to fit.

## Common requests

- “Build a landing page”: choose a full but short run of sections, install each one by its exact slug, and assemble them in the route that already exists.
- “Add a pricing section”: search for pricing items, look at the nearest options, install one, and fill it with the real plans.
- “Use Fader UI Pro components”: look at the current UI first, and choose fitting Pro blocks over hand-built stand-ins.
- “Show me what Pro has”: list the matching items from the live MCP or registry catalog, without showing any source or the token.
