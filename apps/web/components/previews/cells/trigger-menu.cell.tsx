"use client";

import { Popup, Row, Still } from "./still";

export function TriggerMenuCell() {
  return (
    <Still className="w-full max-w-64 items-start gap-1.5">
      <div className="w-full rounded-2xl border border-ring bg-card px-4 py-2.5 text-sm ring-2 ring-ring/20">
        Can you check this <span className="text-fader-accent">@ma</span>
        <span className="ml-px inline-block h-4 w-px translate-y-0.5 bg-foreground" />
      </div>
      <Popup className="ml-20 w-44">
        {["Maya Lin", "Marco Silva"].map((name, index) => (
          <Row key={name} on={index === 0}>
            <span className="grid size-6 place-items-center rounded-full bg-surface-3 text-[10px] font-semibold">
              {name
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </span>
            {name}
          </Row>
        ))}
      </Popup>
    </Still>
  );
}
