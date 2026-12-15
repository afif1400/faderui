---
status: accepted
---

# The catalog grows to about 200 items, and each new one gives an agent an entry of its own

ADR 0001 kept v1 to the `@ui-sdk/react` set, a small group of micro-interactions, and the sounds. On 2026-12-16 the catalog held 114 items (66 components, 20 micro-interactions, 28 sounds), so 86 without the sounds. The free tiers of nine comparable libraries, counted the same day from their own sites, held 33 to 237 items, and the four largest held 119 to 237. The owner decided the same day to grow the web catalog to about 200 items. The catalog may now hold items with no `@ui-sdk/react` counterpart, under one rule.

**The agent entry rule.** Every new component and micro-interaction gives `createAgent().snapshot()` an entry of its own: state an agent can read, and actions when the item has something to operate. It is built on a shipped `@ui-sdk/react` primitive, or on its own `definePrimitive` whose `name` is the registry slug. Controls that only sit next to the item in its preview do not count. An item that is pure decoration, with no state to read and nothing to operate, stays out of the catalog. That rules out backgrounds and visual effects.

The rule also allows one deliberate exception: a control an agent must not answer for the person, such as the confirmation of its own step, is kept from the agent on purpose, and its test asserts that.

## Considered Options

- **Stay with the UI SDK set**: keeps the "every component is agent-operable" claim trivially true, and leaves the library smaller than the four largest free catalogs it is compared with.
- **Match the largest catalogs item for item, decoration included**: the fastest way to a large count. A background or a text effect has nothing for an agent to read, so the one thing that sets the library apart would stop being true of the catalog. A council of five reviewers voted 5 to 0 against backgrounds on 2026-12-16.
- **Grow to about 200 under the agent entry rule (chosen)**: breadth where an agent has something to read or do.

## Consequences

- A read-only entry satisfies the rule. Measured on 2026-12-16 with `createAgent().snapshot()` in the test runner: `Progress` is listed as `{"component":"progress","actions":[],"label":"Upload","value":40,"min":0,"max":100}`.
- The same measurement showed that `Separator`, `Avatar` and `StatusDot` give the agent no entry, and five shipped files (`rolling-counter`, `save-indicator`, `spotlight-card`, `status-dot`, `artifact-split-view`) use no primitive. `tests/agent-coverage.test.tsx` passes for them because it counts any entry in the preview. The rule binds new items from this date; bringing the older ones under it is a separate decision.
- New kinds of item appear, starting with the agent-side pieces. Until the site is regrouped for a larger catalog, they live in the existing three sections.
- Text animations are undecided. Each would have to meet the rule like any other item.
- A paid tier is not part of this growth. If one comes later it holds whole screens an agent runs, not single components, and the rules of ADR 0003 stay as they are.
- Every item is still a new file in Fader UI's own look and motion language, per ADR 0003.
