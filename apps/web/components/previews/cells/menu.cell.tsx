"use client";

import { ChevronRight, Copy, Share2, Trash2 } from "lucide-react";
import { Popup, Row, Still } from "./still";

const KEY = "ml-auto font-mono text-[11px] text-muted-foreground";

export function MenuCell() {
  return (
    <Still className="w-full max-w-56">
      <Popup>
        <Row on>
          <Copy className="size-4 text-muted-foreground" />
          Duplicate
          <span className={KEY}>⌘D</span>
        </Row>
        <Row>
          <Share2 className="size-4 text-muted-foreground" />
          Share
          <ChevronRight className="ml-auto size-4 text-muted-foreground" />
        </Row>
        <div className="my-1 h-px bg-border" />
        <Row className="text-destructive">
          <Trash2 className="size-4" />
          Delete
          <span className={KEY}>⌘⌫</span>
        </Row>
      </Popup>
    </Still>
  );
}
