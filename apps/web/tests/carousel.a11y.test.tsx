import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPlayToggle,
  CarouselPrevious,
  CarouselProgress,
  CarouselViewport,
} from "@/components/ui/carousel";

afterEach(cleanup);

const SLIDES = ["One", "Two", "Three"] as const;

describe("Carousel", () => {
  test("passes axe, navigates via buttons, indicators, keyboard arrows, and UI SDK agent", async () => {
    const observers: Array<() => void> = [];
    const OriginalResizeObserver = globalThis.ResizeObserver;
    class TestResizeObserver {
      private cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
      }
      observe() {
        observers.push(() => this.cb([], this as unknown as ResizeObserver));
      }
      unobserve() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = TestResizeObserver as unknown as typeof ResizeObserver;

    try {
      const agent = createAgent();
      const pages: number[] = [];

      const { container, getByRole } = render(
        <div>
          <Carousel
            aria-label="Gallery slides"
            labels={{ previousSlide: "Back slide", nextSlide: "Forward slide" }}
            onPageChange={(page) => {
              pages.push(page);
            }}
          >
            <CarouselPrevious />
            <CarouselViewport>
              <CarouselContent>
                {SLIDES.map((label) => (
                  <CarouselItem key={label}>
                    <div>{label}</div>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </CarouselViewport>
            <CarouselNext />
            <CarouselPlayToggle />
            <CarouselProgress />
            <CarouselIndicatorGroup>
              {SLIDES.map((label, index) => (
                <CarouselIndicator key={label} page={index + 1} />
              ))}
            </CarouselIndicatorGroup>
          </Carousel>

          <Carousel aria-label="Vertical feed" orientation="vertical">
            <CarouselViewport className="h-32">
              <CarouselContent>
                <CarouselItem>First</CarouselItem>
                <CarouselItem>Second</CarouselItem>
              </CarouselContent>
            </CarouselViewport>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </div>,
      );

      // Provide slide geometry in happy-dom (no layout engine) and trigger measurement.
      const viewport = container.querySelector<HTMLElement>(
        '[aria-label="Gallery slides"] [data-slot="carousel-viewport"]',
      );
      const slides = container.querySelectorAll<HTMLElement>(
        '[aria-label="Gallery slides"] [data-slot="carousel-item"]',
      );
      if (!viewport) throw new Error("Expected carousel viewport");
      Object.defineProperty(viewport, "clientWidth", { configurable: true, value: 320 });
      Object.defineProperty(viewport, "scrollWidth", {
        configurable: true,
        value: 320 * slides.length,
      });
      slides.forEach((slide, index) => {
        slide.style.width = "320px";
        Object.defineProperty(slide, "offsetWidth", { configurable: true, value: 320 });
        Object.defineProperty(slide, "offsetLeft", { configurable: true, value: index * 320 });
      });

      await act(async () => {
        for (const trigger of observers) trigger();
        await new Promise((resolve) => setTimeout(resolve, 20));
      });

      expect((await axe(container)).violations).toEqual([]);

      const nextBtn = getByRole("button", { name: "Forward slide" });
      const prevBtn = getByRole("button", { name: "Back slide" });
      expect(prevBtn.getAttribute("aria-disabled")).toBe("true");

      fireEvent.click(nextBtn);
      expect(pages.at(-1)).toBe(2);

      const thirdTab = getByRole("tab", { name: "Go to slide 3" });
      fireEvent.click(thirdTab);
      expect(pages.at(-1)).toBe(3);

      act(() => {
        thirdTab.focus();
      });
      fireEvent.keyDown(thirdTab, { key: "ArrowLeft" });
      expect(pages.at(-1)).toBe(2);

      const snap = agent.snapshot();
      const galleryEntry = snap.find(
        (item) => item.component === "carousel" && item.label === "Gallery slides",
      );
      if (!galleryEntry) throw new Error("Expected Gallery slides carousel in agent snapshot");

      const nextRes = await act(() =>
        agent.act({ steps: [{ ref: galleryEntry.ref, action: "setPage", args: [1] }] }),
      );
      expect(nextRes.ok).toBe(true);
      expect(pages.at(-1)).toBe(1);
    } finally {
      globalThis.ResizeObserver = OriginalResizeObserver;
    }
  });
});
