import { PopoverContent as UiPopoverContent } from "@ui-sdk/react/popover";
import type { ComponentProps } from "react";

// Read by tests/props-table.test.tsx through the props extractor, never rendered.

export type PanelProps = ComponentProps<typeof UiPopoverContent> & {
  /**
   * Gap between the trigger and the panel.
   * @defaultValue 9
   */
  sideOffset?: number;
  /** @defaultValue "start" */
  align?: "start" | "center" | "end";
  /**
   * Keyboard to show, see {@link https://example.com the spec}.
   * @defaultValue "numeric" for digits, `text` otherwise
   * @see {@link https://example.com}
   */
  keyboard?: string;
  /** @internal Set by the parent panel. */
  parent?: string;
  /** Names the panel. */
  name: string;
};

export function Panel({ sideOffset = 8, parent, keyboard, name, ...props }: PanelProps) {
  return <UiPopoverContent {...props} sideOffset={sideOffset} title={`${parent}${keyboard}${name}`} />;
}
