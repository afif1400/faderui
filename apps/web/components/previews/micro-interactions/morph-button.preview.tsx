"use client";

import { MorphButton } from "@/components/micro/morph-button";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function MorphButtonPreview() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <MorphButton sound onAction={() => wait(1100)} />
      <MorphButton
        sound
        labels={{ action: "Publish", loading: "Publishing", success: "Published" }}
        onAction={async () => {
          await wait(900);
          throw new Error("The demo publish always fails.");
        }}
      />
    </div>
  );
}
