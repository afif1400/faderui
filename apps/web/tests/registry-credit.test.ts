import { expect, test } from "bun:test";
import { REGISTRY_AUTHOR } from "@/lib/credit";
import { allShadcnTargets, buildShadcnItem } from "@/lib/registry-server";
import { buildThemeItem } from "@/lib/theme-registry";

test("registry items carry the configured author credit", async () => {
  const [target] = allShadcnTargets();
  if (!target) return;
  const item = await buildShadcnItem(target.categorySlug, target.slug, { includeContent: false });
  expect(item?.author).toBe(REGISTRY_AUTHOR);
});

test("the theme item carries the configured author credit", () => {
  expect(buildThemeItem().author).toBe(REGISTRY_AUTHOR);
});
