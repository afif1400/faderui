"use client";

import { Bike, TrainFront } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ExpandableCard } from "@/components/ui/expandable-card";

const TRIPS = [
  {
    id: "train",
    icon: TrainFront,
    title: "Lisbon to Porto",
    summary: "Friday 09:30, 2 h 50 min",
    stops: [
      { time: "09:30", place: "Santa Apolónia" },
      { time: "11:12", place: "Coimbra" },
      { time: "12:20", place: "Campanhã" },
    ],
    note: "Coach 4, seats 21 and 22, both by the window on the river side.",
    action: "Add to calendar",
    done: "Added to calendar",
  },
  {
    id: "bike",
    icon: Bike,
    title: "Douro river ride",
    summary: "Saturday 10:00, 24 km",
    stops: [
      { time: "10:00", place: "Ribeira" },
      { time: "11:15", place: "Afurada" },
      { time: "12:30", place: "Foz lighthouse" },
    ],
    note: "Two bikes and helmets are waiting at the shop beside the bridge.",
    action: "Confirm bikes",
    done: "Bikes confirmed",
  },
];

export function ExpandableCardPreview() {
  const [done, setDone] = useState<string[]>([]);

  return (
    <div className="flex min-h-[400px] w-full max-w-md flex-col gap-3">
      {TRIPS.map(({ id, icon: Icon, title, summary, stops, note, action, done: finished }) => (
        <ExpandableCard
          key={id}
          title={title}
          summary={summary}
          media={
            <span className="grid size-11 place-items-center rounded-xl bg-surface-2 text-foreground">
              <Icon className="size-5" strokeWidth={1.6} />
            </span>
          }
        >
          <ol className="flex flex-col gap-2.5">
            {stops.map((stop) => (
              <li key={stop.time} className="flex items-baseline gap-4">
                <span className="w-11 shrink-0 tabular-nums">{stop.time}</span>
                <span className="text-foreground">{stop.place}</span>
              </li>
            ))}
          </ol>
          <p>{note}</p>
          <Button
            size="sm"
            variant={done.includes(id) ? "outline" : "primary"}
            onClick={() =>
              setDone((all) => (all.includes(id) ? all.filter((each) => each !== id) : [...all, id]))
            }
          >
            {done.includes(id) ? finished : action}
          </Button>
        </ExpandableCard>
      ))}
    </div>
  );
}
