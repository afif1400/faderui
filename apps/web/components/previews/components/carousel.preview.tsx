"use client";

import {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselProgress,
  CarouselViewport,
} from "@/components/ui/carousel";

const SLIDES = [
  {
    id: "springs",
    eyebrow: "01 / Motion",
    title: "Calibrated springs",
    detail: "Matched CSS linear() curves and Motion physics keep transitions cohesive.",
    accentClass: "from-fader-accent/25 via-sky/15 to-surface-2",
  },
  {
    id: "audio",
    eyebrow: "02 / Audio",
    title: "Synthesized tactile cues",
    detail: "Opt-in Web Audio presets play only when state changes commit.",
    accentClass: "from-sky/25 via-fader-accent/15 to-surface-2",
  },
  {
    id: "agents",
    eyebrow: "03 / Agents",
    title: "Structured agent actions",
    detail: "Every control exposes deterministic actions through UI SDK snapshots.",
    accentClass: "from-success/25 via-sky/15 to-surface-2",
  },
  {
    id: "a11y",
    eyebrow: "04 / Accessibility",
    title: "Reduced-motion aware",
    detail: "Native scroll snap, roving indicators, and inert off-screen slides.",
    accentClass: "from-warning/25 via-fader-accent/15 to-surface-2",
  },
] as const;

export function CarouselPreview() {
  return (
    <div className="w-full max-w-md">
      <Carousel aria-label="Fader UI highlights" sound>
        <div className="flex items-center gap-2">
          <CarouselPrevious />
          <CarouselViewport className="flex-1">
            <CarouselContent>
              {SLIDES.map((slide) => (
                <CarouselItem key={slide.id}>
                  <div
                    className={`flex min-h-44 flex-col justify-between rounded-xl border border-border bg-linear-to-br p-5 ${slide.accentClass}`}
                  >
                    <span className="text-xs font-medium tracking-wide text-muted-foreground">
                      {slide.eyebrow}
                    </span>
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold text-foreground">{slide.title}</h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {slide.detail}
                      </p>
                    </div>
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
          </CarouselViewport>
          <CarouselNext />
        </div>

        <CarouselProgress />

        <CarouselIndicatorGroup>
          {SLIDES.map((slide, index) => (
            <CarouselIndicator key={slide.id} page={index + 1} />
          ))}
        </CarouselIndicatorGroup>
      </Carousel>
    </div>
  );
}
