import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { previews } from "@/components/previews";
import { registry } from "@/lib/registry";

// Every interactive registry component shows in the UI SDK agent snapshot:
// its default preview, rendered in the simulated DOM, gives `createAgent()` at
// least one entry.

afterEach(cleanup);

/** Components with nothing for an agent to do: no state and no control of their own. */
const NOT_INTERACTIVE: Record<string, string> = {
  sounds: "A sound is a function that plays, not a control; its preview's buttons are demo controls.",
};

/** Interactive components whose preview gives the agent no entry yet. */
const MISSING: Record<string, string> = {};

function previewKey(category: string, entry: (typeof registry)[number]["components"][number]) {
  return entry.examples?.[0]?.previewKey ?? `${category}/${entry.slug}`;
}

async function entriesOf(key: string) {
  const Preview = previews[key];
  const agent = createAgent();
  let view: ReturnType<typeof render> | undefined;
  await act(async () => {
    view = render(<Preview />);
  });
  // Previews load lazily; wait for the chunk, then a beat for effects.
  for (let i = 0; i < 300 && !view?.container.firstElementChild; i++)
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
  return agent.snapshot().filter((entry) => !("offPage" in entry && entry.offPage));
}

for (const category of registry) {
  describe(category.slug, () => {
    for (const entry of category.components) {
      const name = `${category.slug}/${entry.slug}`;
      if (NOT_INTERACTIVE[category.slug] || NOT_INTERACTIVE[name]) continue;
      const key = previewKey(category.slug, entry);
      const check = async () => {
        expect(previews[key]).toBeDefined();
        expect((await entriesOf(key)).length).toBeGreaterThan(0);
      };
      if (MISSING[name]) test.todo(`${name} shows in the agent snapshot (${MISSING[name]})`, check);
      else test(`${name} shows in the agent snapshot`, check);
    }
  });
}

test("the lists name only registry components", () => {
  const names = new Set(registry.flatMap((c) => [c.slug, ...c.components.map((e) => `${c.slug}/${e.slug}`)]));
  for (const name of [...Object.keys(NOT_INTERACTIVE), ...Object.keys(MISSING)]) expect(names.has(name)).toBe(true);
});
