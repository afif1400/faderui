import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import type { ComponentProps } from "react";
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
  createCarouselController,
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

  test("passes a function className to every part", () => {
    render(
      <Carousel className={() => "fn-root"}>
        <CarouselViewport className={() => "fn-viewport"}>
          <CarouselContent className={() => "fn-content"}>
            <CarouselItem className={() => "fn-item"}>One</CarouselItem>
          </CarouselContent>
        </CarouselViewport>
        <CarouselPrevious className={() => "fn-previous"} />
        <CarouselNext className={() => "fn-next"} />
        <CarouselPlayToggle className={() => "fn-play"} />
        <CarouselIndicatorGroup className={() => "fn-indicators"}>
          <CarouselIndicator page={1} className={() => "fn-indicator"} />
        </CarouselIndicatorGroup>
      </Carousel>,
    );

    const parts = [
      "root", "viewport", "content", "item", "previous", "next", "indicators", "indicator",
      "play",
    ];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("names indicators without a page after their order", () => {
    const { getAllByRole } = render(
      <Carousel labels={{ slideNumber: "Bild {page}" }}>
        <CarouselViewport>
          <CarouselContent>
            <CarouselItem>One</CarouselItem>
            <CarouselItem>Two</CarouselItem>
          </CarouselContent>
        </CarouselViewport>
        <CarouselIndicatorGroup>
          <CarouselIndicator />
          <CarouselIndicator />
          <CarouselIndicator aria-label="Last" />
        </CarouselIndicatorGroup>
      </Carousel>,
    );

    // No layout here, so the carousel counts one page and hides the other tabs.
    const tabs = getAllByRole("tab", { hidden: true });
    expect(tabs.map((tab) => tab.getAttribute("aria-label") ?? tab.textContent)).toEqual([
      "Bild 1",
      "Bild 2",
      "Last",
    ]);
  });

  test("gives parts outside the carousel the labels of the carousel they drive", () => {
    const controller = createCarouselController();
    const example = (labels?: ComponentProps<typeof Carousel>["labels"]) => (
      <div>
        <CarouselPrevious controller={controller} />
        <CarouselPlayToggle controller={controller} />
        <CarouselIndicatorGroup controller={controller}>
          <CarouselIndicator page={1} />
        </CarouselIndicatorGroup>
        <Carousel controller={controller} labels={labels}>
          <CarouselViewport>
            <CarouselContent>
              <CarouselItem>One</CarouselItem>
            </CarouselContent>
          </CarouselViewport>
        </Carousel>
      </div>
    );

    const { getByRole, rerender } = render(example());
    expect(getByRole("tab", { name: "Go to slide 1" })).toBeTruthy();

    rerender(
      example({ slideNumber: "Bild {page}", previousSlide: "Zurück", indicatorsLabel: "Bilder" }),
    );
    expect(getByRole("tab", { name: "Bild 1" })).toBeTruthy();
    expect(getByRole("button", { name: "Zurück" })).toBeTruthy();
    expect(getByRole("tablist", { name: "Bilder" })).toBeTruthy();
  });
});
