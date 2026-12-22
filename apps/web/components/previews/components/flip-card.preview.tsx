"use client";

import { FlipCard } from "@/components/ui/flip-card";

export function FlipCardPreview() {
  return (
    <div className="grid w-full max-w-xl gap-6 sm:grid-cols-2">
      <FlipCard
        label="Spanish word of the day"
        front={
          <div className="flex min-h-40 flex-col justify-between gap-6">
            <span className="text-xs font-medium text-muted-foreground">Spanish · B1</span>
            <div>
              <p className="text-3xl font-semibold tracking-tight">madrugada</p>
              <p className="mt-1 text-sm text-muted-foreground">noun, feminine</p>
            </div>
          </div>
        }
        back={
          <div className="flex min-h-40 flex-col gap-3">
            <span className="text-xs font-medium text-muted-foreground">Meaning</span>
            <p className="text-lg font-medium leading-snug">The small hours, between midnight and dawn.</p>
            <p className="text-sm italic text-muted-foreground">Salimos de la fiesta de madrugada.</p>
          </div>
        }
      />
      <FlipCard
        label="Team plan"
        axis="x"
        front={
          <div className="flex min-h-40 flex-col justify-between gap-6">
            <span className="text-xs font-medium text-muted-foreground">Team plan</span>
            <div>
              <p className="text-3xl font-semibold tracking-tight">
                $24<span className="text-base font-medium text-muted-foreground"> per seat a month</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">Billed yearly. Turn over for what is in it.</p>
            </div>
          </div>
        }
        back={
          <div className="flex flex-col gap-3">
            <span className="text-xs font-medium text-muted-foreground">Included</span>
            <ul className="flex flex-col gap-1.5 text-sm">
              <li>Unlimited projects and guests</li>
              <li>Shared libraries and version history</li>
              <li>SAML single sign-on</li>
              <li>Priority support, four-hour reply</li>
            </ul>
            <a href="#pricing" className="mt-1 self-start text-sm font-medium underline underline-offset-4">
              Compare plans
            </a>
          </div>
        }
      />
    </div>
  );
}
