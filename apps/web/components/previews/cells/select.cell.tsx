"use client";

import { Check, ChevronDown } from "lucide-react";
import { Pill, Popup, Row, Still } from "./still";

export function SelectCell() {
  return (
    <Still className="w-full max-w-56 gap-1.5">
      <Pill className="border-border-strong">
        Weekly
        <ChevronDown className="ml-auto size-4 rotate-180 text-muted-foreground" />
      </Pill>
      <Popup>
        <Row>Daily</Row>
        <Row on>
          Weekly
          <Check className="ml-auto size-4 text-fader-accent" />
        </Row>
        <Row>Monthly</Row>
      </Popup>
    </Still>
  );
}
