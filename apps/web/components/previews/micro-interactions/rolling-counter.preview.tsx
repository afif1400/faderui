"use client";

import { useState } from "react";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { Button } from "@/components/ui/button";

export function RollingCounterPreview() {
  const [value, setValue] = useState(1248);

  return (
    <div className="flex flex-col items-center gap-4">
      <RollingCounter
        value={value}
        prefix="$"
        size="lg"
        format={(num) => num.toLocaleString("en-US")}
      />
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setValue((v) => Math.max(0, v - 125))}>
          -125
        </Button>
        <Button size="sm" variant="outline" onClick={() => setValue((v) => v + 1)}>
          +1
        </Button>
        <Button size="sm" variant="primary" onClick={() => setValue((v) => v + 250)}>
          +250
        </Button>
      </div>
    </div>
  );
}
