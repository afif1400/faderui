"use client";

import { useState } from "react";
import { type ModelEffort, ModelSelector, type ModelSelectorModel } from "@/components/ui/model-selector";

const MODELS: ModelSelectorModel[] = [
  {
    id: "lumen-pro",
    name: "Lumen Pro",
    provider: "Northwind Labs",
    description: "Careful, long-form reasoning for large refactors and design reviews.",
    abilities: ["reasoning", "tools", "long-context"],
    contextWindow: 400_000,
    price: "$12 / M",
    efforts: ["low", "medium", "high"],
  },
  {
    id: "lumen-swift",
    name: "Lumen Swift",
    provider: "Northwind Labs",
    description: "Fast edits, quick answers and autocomplete-sized tasks.",
    abilities: ["tools", "vision"],
    contextWindow: 128_000,
    price: "$0.80 / M",
  },
  {
    id: "quill-max",
    name: "Quill Max",
    provider: "Harbor AI",
    description: "Deep planning across a whole repository, slower and thorough.",
    abilities: ["reasoning", "tools", "vision", "long-context"],
    contextWindow: 1_000_000,
    price: "$18 / M",
    efforts: ["minimal", "low", "medium", "high", "max"],
    defaultEffort: "high",
  },
  {
    id: "quill-mini",
    name: "Quill Mini",
    provider: "Harbor AI",
    description: "Small and cheap, for summaries and triage.",
    abilities: ["tools"],
    contextWindow: 64_000,
    price: "$0.20 / M",
  },
  {
    id: "ember-voice",
    name: "Ember Voice",
    provider: "Cinder Systems",
    description: "Listens and speaks for hands-free sessions.",
    abilities: ["audio", "tools"],
    contextWindow: 32_000,
    price: "$4 / hr",
  },
  {
    id: "ember-research",
    name: "Ember Research",
    provider: "Cinder Systems",
    description: "Preview model, available to the research team only.",
    abilities: ["reasoning", "long-context"],
    contextWindow: 2_000_000,
    disabled: true,
  },
];

export function ModelSelectorPreview() {
  const [model, setModel] = useState<string | null>("lumen-pro");
  const [effort, setEffort] = useState<ModelEffort | null>("medium");

  return (
    <div className="flex w-full max-w-xl flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-xs">
      <p className="px-2 pt-1 text-sm text-muted-foreground">Move the session store to the new cache layer and keep the old keys readable.</p>
      <ModelSelector
        models={MODELS}
        value={model}
        onValueChange={setModel}
        effort={effort}
        onEffortChange={setEffort}
      />
    </div>
  );
}
