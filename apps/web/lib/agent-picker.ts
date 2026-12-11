import { allCatalogItems } from "@/lib/catalog";
import type { PickerRow } from "@/lib/catalog/types";

export type { PickerRow };

/**
 * The Fader UI skill's picker: assembled from per-item catalog metadata.
 * `bun scripts/sync-skill.ts` writes it into skills/faderui/SKILL.md, and
 * `check:registry` fails when the two differ or a slug here is not a real
 * install slug. `avoid` is Markdown: name slugs in backticks.
 */
export const agentPicker: PickerRow[] = allCatalogItems.flatMap((item) => item.picker ?? []);

export const PICKER_START = "<!-- picker:start (generated from lib/agent-picker.ts; run bun scripts/sync-skill.ts) -->";
export const PICKER_END = "<!-- picker:end -->";

/** The picker as the Markdown table SKILL.md shows. */
export function pickerTable() {
  return [
    "| User asks for | Install `@faderui/...` | Avoid |",
    "| --- | --- | --- |",
    ...agentPicker.map(
      (row) => `| ${row.ask} | ${row.install.map((slug) => `\`${slug}\``).join(", ")} | ${row.avoid} |`,
    ),
  ].join("\n");
}

/** Slugs a row names: its installs, and any backticked slug in `avoid`. */
export function pickerSlugs(row: PickerRow) {
  const avoided = [...row.avoid.matchAll(/`([a-z0-9-]+)`/g)].map((match) => match[1] ?? "");
  return [...row.install, ...avoided];
}
