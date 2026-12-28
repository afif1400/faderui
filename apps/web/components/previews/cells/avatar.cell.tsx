"use client";

import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";

export function AvatarCell() {
  return (
    <AvatarGroup size="lg" aria-label="Team">
      {["AL", "GH", "MK", "RS"].map((name) => (
        <Avatar key={name}>
          <AvatarFallback>{name}</AvatarFallback>
        </Avatar>
      ))}
      <Avatar>
        <AvatarFallback>+4</AvatarFallback>
      </Avatar>
    </AvatarGroup>
  );
}
