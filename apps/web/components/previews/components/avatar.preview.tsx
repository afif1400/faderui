"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

function portraitDataUri(start: string, end: string, accent: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${start}"/><stop offset="100%" stop-color="${end}"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><circle cx="48" cy="37" r="16" fill="${accent}" opacity="0.92"/><path d="M20 88c4-18 16-28 28-28s24 10 28 28" fill="${accent}" opacity="0.85"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const PORTRAIT_A = portraitDataUri("#bf5520", "#2a66c8", "#fcfcfa");
const PORTRAIT_B = portraitDataUri("#0f7a5c", "#2a66c8", "#fcfcfa");
const PORTRAIT_C = portraitDataUri("#2a66c8", "#16171a", "#f4f4f1");

export function AvatarPreview() {
  const [broken, setBroken] = useState(false);

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex items-center gap-3">
        <Avatar size="sm">
          <AvatarImage src={broken ? "" : PORTRAIT_A} alt="Ada Lovelace" />
          <AvatarFallback>
            <span aria-hidden="true">AL</span>
            <span className="sr-only">Ada Lovelace</span>
          </AvatarFallback>
        </Avatar>

        <Avatar size="md">
          <AvatarImage src={broken ? "" : PORTRAIT_B} alt="Grace Hopper" />
          <AvatarFallback>
            <span aria-hidden="true">GH</span>
            <span className="sr-only">Grace Hopper</span>
          </AvatarFallback>
        </Avatar>

        <Avatar size="lg" shape="rounded">
          <AvatarImage src={broken ? "" : PORTRAIT_C} alt="Alan Kay" />
          <AvatarFallback>
            <span aria-hidden="true">AK</span>
            <span className="sr-only">Alan Kay</span>
          </AvatarFallback>
        </Avatar>

        <Avatar size="md">
          <AvatarFallback />
        </Avatar>
      </div>

      <div className="flex items-center gap-4">
        <AvatarGroup size="sm" aria-label="Design systems team">
          <Avatar>
            <AvatarImage src={PORTRAIT_A} alt="Ada Lovelace" />
            <AvatarFallback>AL</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarImage src={PORTRAIT_B} alt="Grace Hopper" />
            <AvatarFallback>GH</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback>MK</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback>+4</AvatarFallback>
          </Avatar>
        </AvatarGroup>

        <Button
          size="sm"
          variant="outline"
          onClick={() => setBroken((current) => !current)}
        >
          {broken ? "Restore images" : "Show fallback"}
        </Button>
      </div>
    </div>
  );
}
