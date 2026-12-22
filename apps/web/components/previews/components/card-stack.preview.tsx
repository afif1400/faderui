"use client";

import { CardStack, type CardStackItem } from "@/components/ui/card-stack";

const HOMES = [
  { id: "alfama", name: "Alfama loft", city: "Lisbon", rent: "€1,450", rooms: "2 rooms", detail: "Balcony over the river, top floor, no lift." },
  { id: "cedofeita", name: "Cedofeita studio", city: "Porto", rent: "€880", rooms: "1 room", detail: "Ten minutes on foot to the metro, quiet street." },
  { id: "graca", name: "Graça flat", city: "Lisbon", rent: "€1,720", rooms: "3 rooms", detail: "Shared garden, newly fitted kitchen, pets welcome." },
  { id: "foz", name: "Foz terrace", city: "Porto", rent: "€1,960", rooms: "2 rooms", detail: "Roof terrace, two streets from the beach." },
  { id: "campo", name: "Campo de Ourique duplex", city: "Lisbon", rent: "€2,100", rooms: "3 rooms", detail: "Two floors, market on the corner, street parking." },
];

const CARDS: CardStackItem[] = HOMES.map((home) => ({
  id: home.id,
  label: home.name,
  content: (
    <div className="flex min-h-40 flex-col gap-4 pt-8">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-lg font-semibold tracking-tight">{home.name}</p>
        <p className="shrink-0 text-sm text-muted-foreground">{home.city}</p>
      </div>
      <p className="text-3xl font-semibold tracking-tight tabular-nums">
        {home.rent}
        <span className="text-sm font-medium text-muted-foreground"> a month</span>
      </p>
      <p className="mt-auto text-sm leading-relaxed text-muted-foreground">
        {home.rooms}. {home.detail}
      </p>
    </div>
  ),
}));

export function CardStackPreview() {
  return <CardStack label="Homes to view" cards={CARDS} choices={{ left: "Skip", right: "Keep" }} />;
}
