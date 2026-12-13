"use client";

import { MorphButton } from "@/components/micro/morph-button";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function MorphButtonPreview() {
  return (
    // One fixed slot per button, so a morph never pushes its neighbour.
    <div className="grid grid-cols-1 justify-items-center gap-3 sm:grid-cols-[8rem_10.5rem]">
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
