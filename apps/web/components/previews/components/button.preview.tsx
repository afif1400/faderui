"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function ButtonPreview() {
  const [saved, setSaved] = useState(false);

  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      <Button
        sound
        pendingAnnouncement="Saving changes"
        onClick={async () => {
          await wait(700);
          setSaved(true);
        }}
      >
        {saved ? "Saved" : "Save changes"}
      </Button>
      <Button variant="secondary" sound>
        Secondary
      </Button>
      <Button variant="outline" sound>
        Outline
      </Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">Delete</Button>
    </div>
  );
}
