"use client";

import { ModelSelector, type ModelSelectorModel } from "@/components/ui/model-selector";

const MODELS: ModelSelectorModel[] = [
  { id: "pro", name: "Lumen Pro", provider: "Northwind Labs", description: "Careful, for large changes.", abilities: ["reasoning", "tools"], contextWindow: 400_000, efforts: ["low", "medium", "high"] },
  { id: "swift", name: "Lumen Swift", provider: "Northwind Labs", description: "Quick answers and small edits.", abilities: ["tools"], contextWindow: 128_000 },
];

export function ModelSelectorCell() {
  return <ModelSelector models={MODELS} defaultValue="pro" defaultEffort="medium" />;
}
