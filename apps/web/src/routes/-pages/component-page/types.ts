import type { PropsView } from "@/lib/props-view";
import type { ComponentCredit, ComponentExample } from "@/lib/registry";
import type { SourceBundle, SourceRef } from "@/lib/source-cache";

export type ComponentPageInput = { category: string; slug: string };

/** The code of an item: an example that uses it, and everything it installs. */
export type SourceView = { usage: SourceRef; bundle: SourceBundle };

export type ExampleData = SourceView & {
  example: ComponentExample;
  props: PropsView;
};

export type CreditGroup = { credit: ComponentCredit; examples: ComponentExample[] };
