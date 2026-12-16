import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { axe } from "jest-axe";
import {
  Timeline,
  TimelineConnector,
  TimelineContent,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "@/components/ui/timeline";

afterEach(cleanup);

describe("Timeline", () => {
  test("passes axe, marks current step, and supports vertical roving arrow navigation", async () => {
    const { container, getAllByRole, getByRole } = render(
      <Timeline aria-label="Release pipeline">
        <TimelineItem value="build" status="complete">
          <TimelineMarker />
          <TimelineConnector />
          <TimelineContent>
            <TimelineTitle>Build finished</TimelineTitle>
            <TimelineTime dateTime="2026-12-10T09:00">09:00</TimelineTime>
            <TimelineDescription>Compiled assets cleanly.</TimelineDescription>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem value="deploy" status="current">
          <TimelineMarker />
          <TimelineConnector />
          <TimelineContent>
            <TimelineTitle>Deploying</TimelineTitle>
            <TimelineTime dateTime="2026-12-10T09:05">09:05</TimelineTime>
            <TimelineDescription>Uploading to edge nodes.</TimelineDescription>
          </TimelineContent>
        </TimelineItem>
        <TimelineItem value="verify" status="upcoming">
          <TimelineMarker />
          <TimelineConnector />
          <TimelineContent>
            <TimelineTitle>Verify checks</TimelineTitle>
            <TimelineTime dateTime="2026-12-10T09:10">09:10</TimelineTime>
            <TimelineDescription>Waiting on deploy.</TimelineDescription>
          </TimelineContent>
        </TimelineItem>
      </Timeline>,
    );

    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("list", { name: "Release pipeline" })).toBeTruthy();

    const items = getAllByRole("listitem");
    expect(items).toHaveLength(3);
    const [first, second, third] = items;
    if (!first || !second || !third) throw new Error("Expected 3 timeline items");
    expect(first.hasAttribute("data-complete")).toBe(true);
    expect(second.getAttribute("aria-current")).toBe("step");
    expect(second.getAttribute("tabindex")).toBe("0");
    expect(third.hasAttribute("data-upcoming")).toBe(true);

    // Arrow key roving focus
    second.focus();
    fireEvent.keyDown(second, { key: "ArrowDown" });
    expect(document.activeElement).toBe(third);
    fireEvent.keyDown(third, { key: "Home" });
    expect(document.activeElement).toBe(first);
  });

  test("supports horizontal orientation with Left/Right arrow navigation", async () => {
    const { container, getAllByRole } = render(
      <Timeline orientation="horizontal" loop={false} aria-label="Roadmap">
        <TimelineItem value="q1" status="complete">
          <TimelineMarker />
          <TimelineConnector />
          <TimelineTitle>Kickoff</TimelineTitle>
          <TimelineTime dateTime="2026-01">Jan</TimelineTime>
        </TimelineItem>
        <TimelineItem value="q2" status="current">
          <TimelineMarker />
          <TimelineConnector />
          <TimelineTitle>Launch</TimelineTitle>
          <TimelineTime dateTime="2026-06">Jun</TimelineTime>
        </TimelineItem>
      </Timeline>,
    );

    expect((await axe(container)).violations).toEqual([]);
    const [first, second] = getAllByRole("listitem");
    if (!first || !second) throw new Error("Expected 2 horizontal timeline items");
    second.focus();
    fireEvent.keyDown(second, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(first);
  });

  test("takes className as a function of its state on every UI SDK part", () => {
    const { container } = render(
      <Timeline aria-label="Styled" className={(state) => `fn-root-${state.orientation}`}>
        <TimelineItem
          value="build"
          status="complete"
          className={(state) => `fn-item-${state.status}`}
        >
          <TimelineMarker className={(state) => `fn-marker-${state.status}`} />
          <TimelineConnector className={(state) => `fn-connector-${state.status}`} />
          <TimelineTitle className={(state) => `fn-title-${state.status}`}>Build</TimelineTitle>
          <TimelineTime
            dateTime="2026-12-10T09:00"
            className={(state) => `fn-time-${state.status}`}
          >
            09:00
          </TimelineTime>
          <TimelineDescription className={(state) => `fn-description-${state.status}`}>
            Done
          </TimelineDescription>
        </TimelineItem>
      </Timeline>,
    );
    expect(container.querySelector(".fn-root-vertical")?.className).toContain("flex-col");
    for (const part of ["item", "marker", "connector", "title", "time", "description"]) {
      const element = container.querySelector(`.fn-${part}-complete`);
      expect(element?.getAttribute("data-slot")).toBe(
        part === "item" ? "timeline-item" : `timeline-${part}`,
      );
      expect(element?.classList.length).toBeGreaterThan(1);
    }
  });
});
