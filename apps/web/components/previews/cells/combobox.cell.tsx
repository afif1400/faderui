"use client";

import { X } from "lucide-react";
import { Pill, Popup, Row, Still } from "./still";

export function ComboboxCell() {
  return (
    <Still className="w-full max-w-56 gap-1.5">
      <Pill className="border-ring ring-2 ring-ring/20">
        <span className="flex items-center">
          Ber
          <span className="ml-px h-4 w-px bg-foreground" />
        </span>
        <X className="ml-auto size-3.5 text-muted-foreground" />
      </Pill>
      <Popup>
        <Row on>
          <span>
            <b className="font-semibold">Ber</b>gen
          </span>
        </Row>
        <Row>
          <span>
            <b className="font-semibold">Ber</b>lin
          </span>
        </Row>
        <Row>
          <span>
            <b className="font-semibold">Ber</b>n
          </span>
        </Row>
      </Popup>
    </Still>
  );
}
