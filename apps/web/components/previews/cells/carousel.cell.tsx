"use client";

import {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
} from "@/components/ui/carousel";

export function CarouselCell() {
  return (
    <Carousel aria-label="Days" sound className="w-full">
      <div className="flex items-center gap-2.5">
        <CarouselPrevious />
        <CarouselViewport className="flex-1">
          <CarouselContent>
            {["Mon", "Tue", "Wed", "Thu"].map((day, index) => (
              <CarouselItem key={day}>
                <div className="flex h-28 flex-col justify-between rounded-2xl bg-surface-2 p-4">
                  <span className="text-sm text-muted-foreground">{day}</span>
                  <span className="text-4xl font-semibold tracking-tighter tabular-nums">{index + 14}</span>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
        </CarouselViewport>
        <CarouselNext />
      </div>
      <CarouselIndicatorGroup>
        {[1, 2, 3, 4].map((page) => (
          <CarouselIndicator key={page} page={page} />
        ))}
      </CarouselIndicatorGroup>
    </Carousel>
  );
}
