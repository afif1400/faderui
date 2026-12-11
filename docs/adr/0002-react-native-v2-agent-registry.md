---
status: accepted
---

# Defer React Native to v2 with a dedicated in-app agent registry

`apps/native` is removed from Fader UI v1 and deferred to v2 after the web library ships. Research in `docs/research/react-native-ui-sdk.md` established that `@ui-sdk/core` and `@ui-sdk/react` are DOM-only (relying on `window`, `document`, `HTMLElement`, `getComputedStyle`, `requestAnimationFrame`, and `react-dom >= 19`) and found no verified in-app React Native agent registry (only external device drivers like `agent-device` plus unverified search-result leads). Although that research note recommended keeping the inherited native primitives and starting an in-app registry immediately, the owner explicitly overrode that recommendation to keep v1 focused and drop inherited native code (~99% unchanged from upstream in our diff, with 16 of 41 components in `apps/web/lib/native/catalog.json` belonging to the dropped Agent category).

## Considered Options

- **Ship the inherited `apps/native` in v1 (and add an in-app registry now)**: Keeps 41 components that are ~99% upstream code, 16 of which mirror the Agent components dropped on web, and splits focus before web v1 ships.
- **Port `@ui-sdk/core` to React Native before v1**: Requires building a full non-DOM platform layer (focus, layout, portals, accessibility, animation presence) and would delay web v1 indefinitely.
- **Defer React Native to v2 and build an original Reanimated set + thin in-app agent registry (chosen)**: Keeps v1 focused on the web library, while making agent-operable animated React Native components a clear differentiator for v2 (evaluating `@rn-primitives` vs. custom hooks at v2 design time).
