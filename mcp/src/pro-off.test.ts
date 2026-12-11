import { expect, test } from "bun:test";
import { isProEnabled } from "./pro-registry";

test("Pro is off unless registry, API and KV are all configured", () => {
  expect(isProEnabled({})).toBe(false);
  expect(isProEnabled({ PRO_REGISTRY_URL: "https://x.test" })).toBe(false);
  expect(isProEnabled({ PRO_REGISTRY_URL: "https://x.test", PRO_API_URL: "https://y.test", OAUTH_KV: {} })).toBe(true);
});
