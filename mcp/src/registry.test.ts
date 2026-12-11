import { afterEach, expect, test } from "bun:test";
import { getEntry, getIndex, getMarkdown, resolveRegistryUrl } from "./registry";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("resolveRegistryUrl defaults to localhost:3000 and strips trailing slashes", () => {
  expect(resolveRegistryUrl({})).toBe("http://localhost:3000");
  expect(resolveRegistryUrl({ REGISTRY_URL: "https://example.test///" })).toBe(
    "https://example.test",
  );
});

test("registry fetches use WEB_WORKER Service Binding when bound", async () => {
  const seenUrls: string[] = [];
  globalThis.fetch = (async () => {
    throw new Error("global fetch must not be called when WEB_WORKER is bound");
  }) as unknown as typeof fetch;

  const env = {
    REGISTRY_URL: "https://example.test",
    WEB_WORKER: {
      fetch: async (input: RequestInfo | URL) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
        seenUrls.push(url);
        if (url.endsWith("/r")) {
          return new Response(
            JSON.stringify({ name: "Fader UI", description: "", site: "https://example.test", categories: [], components: [] }),
            { headers: { "content-type": "application/json" } },
          );
        }
        if (url.endsWith("/r/button.md")) {
          return new Response("# Button\n", { headers: { "content-type": "text/markdown" } });
        }
        return new Response(
          JSON.stringify({ slug: "button", name: "Button", description: "", category: "components", detail_url: "", raw_url: "", page_url: "", dependencies: [], internal: [], files: [] }),
          { headers: { "content-type": "application/json" } },
        );
      },
    },
  };

  const index = await getIndex(env);
  const entry = await getEntry(env, "button");
  const markdown = await getMarkdown(env, "button");

  expect(index.name).toBe("Fader UI");
  expect(entry.slug).toBe("button");
  expect(markdown).toBe("# Button\n");
  expect(seenUrls).toEqual([
    "https://example.test/r",
    "https://example.test/r/button",
    "https://example.test/r/button.md",
  ]);
});

test("registry fetches fall back to global fetch when WEB_WORKER is unbound", async () => {
  const seenUrls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    seenUrls.push(url);
    return new Response(
      JSON.stringify({ name: "Fader UI", description: "", site: "https://example.test", categories: [], components: [] }),
      { headers: { "content-type": "application/json" } },
    );
  }) as unknown as typeof fetch;

  const index = await getIndex({ REGISTRY_URL: "https://example.test" });
  expect(index.name).toBe("Fader UI");
  expect(seenUrls).toEqual(["https://example.test/r"]);
});
