import { afterEach } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register();

afterEach(() => {
  for (const el of document.querySelectorAll("[data-ui-sdk-announcer]")) {
    el.remove();
  }
});

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// Browser APIs that motion touches but happy-dom omits.
// Stubbed so components mount in the test DOM without throwing.
if (typeof window.matchMedia !== "function") {
  window.matchMedia = (query: string) =>
    ({
      // Render the reduced-motion path in tests: deterministic, no JS springs
      // or scroll engines to settle, so axe sees stable markup.
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

class StubObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

globalThis.ResizeObserver ??= StubObserver as unknown as typeof ResizeObserver;
globalThis.IntersectionObserver ??=
  StubObserver as unknown as typeof IntersectionObserver;

if (typeof window.scrollTo !== "function") {
  window.scrollTo = () => {};
}

URL.createObjectURL ??= () => "blob:test-upload";
URL.revokeObjectURL ??= () => {};

// Newer happy-dom ships the Web Animations API, and Motion uses it when it
// exists. Its cancel() rejects `finished` without marking the promise
// handled, which fails the run as an unhandled error. Without the API, Motion
// animates in JS, as it did before happy-dom had it.
delete (Element.prototype as { animate?: unknown }).animate;

// Shiki's WASM loader reads its binary with Response.bytes(), which
// happy-dom's Response omits.
Response.prototype.bytes ??= async function (this: Response) {
  return new Uint8Array(await this.arrayBuffer());
};
