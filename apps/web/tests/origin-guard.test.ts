import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  assertCleanDistOrigins,
  assertProductionOrigins,
  isStrictOriginMode,
  scanDistForLocalhost,
} from "../scripts/origin-guard";

test("isStrictOriginMode stays off for local dev and pre-domain CI, and activates on opt-in triggers", () => {
  expect(isStrictOriginMode({}, [])).toBe(false);
  expect(isStrictOriginMode({ CI: "true" }, [])).toBe(false);
  expect(isStrictOriginMode({ CI: "true", FADERUI_SITE_URL: "" }, [])).toBe(false);

  expect(isStrictOriginMode({ FADERUI_STRICT_ORIGIN: "1" }, [])).toBe(true);
  expect(isStrictOriginMode({ FADERUI_STRICT_ORIGIN: "true" }, [])).toBe(true);
  expect(isStrictOriginMode({}, ["--strict-origin"])).toBe(true);
  expect(
    isStrictOriginMode({ CI: "true", FADERUI_SITE_URL: "https://example.test" }, []),
  ).toBe(true);
});

test("assertProductionOrigins rejects localhost and 127.0.0.1 origins and accepts production origins", () => {
  expect(() =>
    assertProductionOrigins({
      siteUrl: "http://localhost:3000",
      mcpUrl: "https://mcp.example.test",
    }),
  ).toThrow(/SITE_URL/);

  expect(() =>
    assertProductionOrigins({
      siteUrl: "https://example.test",
      mcpUrl: "http://127.0.0.1:8787",
    }),
  ).toThrow(/MCP_URL/);

  expect(() =>
    assertProductionOrigins({
      siteUrl: "https://example.test",
      mcpUrl: "https://mcp.example.test",
    }),
  ).not.toThrow();
});

test("scanDistForLocalhost flags leaked localhost URLs across generated artifacts and ignores binary assets", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "faderui-origin-guard-"));
  try {
    await mkdir(path.join(dir, "__worker/r"), { recursive: true });
    await mkdir(path.join(dir, "og/cards"), { recursive: true });
    await writeFile(path.join(dir, "index.html"), "<a href='https://example.test'>ok</a>");
    await writeFile(path.join(dir, "llms.txt"), "MCP: http://localhost:8787/mcp\n");
    await writeFile(path.join(dir, "sitemap.xml"), "<loc>https://example.test/</loc>");
    await writeFile(
      path.join(dir, "__worker/r/button.body"),
      '{"page_url":"http://localhost:3000/components/button"}',
    );
    // Binary assets (PNGs) should be skipped even if raw bytes happened to match.
    await writeFile(path.join(dir, "og/cards/default.png"), "http://localhost:3000");

    const violations = await scanDistForLocalhost(dir);
    expect(violations).toEqual([
      { file: "__worker/r/button.body", matches: ["localhost:3000"] },
      { file: "llms.txt", matches: ["localhost:8787"] },
    ]);
    await expect(assertCleanDistOrigins(dir)).rejects.toThrow(/2 generated file/);

    // Once cleaned up, assertCleanDistOrigins passes.
    await writeFile(path.join(dir, "llms.txt"), "MCP: https://mcp.example.test/mcp\n");
    await writeFile(
      path.join(dir, "__worker/r/button.body"),
      '{"page_url":"https://example.test/components/button"}',
    );
    await expect(assertCleanDistOrigins(dir)).resolves.toBeUndefined();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
