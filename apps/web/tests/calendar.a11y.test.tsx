import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Calendar,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarMonthSelect,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  CalendarYearSelect,
} from "@/components/ui/calendar";

afterEach(cleanup);

describe("Calendar", () => {
  test("passes axe, supports keyboard grid navigation, range mode, unavailable dates, and UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Calendar
          defaultValue="2026-10-16"
          defaultMonth="2026-10"
          today="2026-10-16"
          unavailable={[{ weekday: [0, 6] }]}
        />
        <Calendar
          mode="range"
          defaultValue={["2026-10-12", "2026-10-15"]}
          defaultMonth="2026-10"
          today="2026-10-16"
        />
        <Calendar
          disabled
          defaultValue="2026-10-16"
          defaultMonth="2026-10"
          today="2026-10-16"
        />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const grid = container.querySelectorAll('[role="grid"]')[0] as HTMLElement;
    const selectedCell = grid.querySelector('[data-value="2026-10-16"]') as HTMLElement;
    expect(selectedCell.getAttribute("aria-selected")).toBe("true");

    const weekendCell = grid.querySelector('[data-value="2026-10-17"]') as HTMLElement;
    expect(weekendCell.getAttribute("aria-disabled")).toBe("true");
    expect(weekendCell.hasAttribute("data-unavailable")).toBe(true);

    act(() => {
      selectedCell.focus();
    });
    fireEvent.keyDown(selectedCell, { key: "ArrowLeft" });
    const prevDay = grid.querySelector('[data-value="2026-10-15"]') as HTMLElement;
    expect(document.activeElement).toBe(prevDay);

    const nextButtons = container.querySelectorAll('[data-slot="calendar-next"]');
    fireEvent.click(nextButtons[0] as HTMLElement);
    expect(getByRole("heading", { name: "November 2026" })).toBeTruthy();

    const snap = agent.snapshot();
    const calendars = snap.filter((item) => item.component === "calendar");
    expect(calendars.length).toBeGreaterThanOrEqual(2);

    const primaryCal = calendars[0];
    if (!primaryCal) throw new Error("Expected primary calendar in agent snapshot");
    const setRes = await act(() =>
      agent.act({ steps: [{ ref: primaryCal.ref, action: "setValue", args: ["2026-11-12"] }] }),
    );
    expect(setRes.ok).toBe(true);
    expect(
      container
        .querySelectorAll('[role="grid"]')[0]
        ?.querySelector('[data-value="2026-11-12"]')
        ?.getAttribute("aria-selected"),
    ).toBe("true");

    const disabledCal = calendars.at(-1);
    if (!disabledCal) throw new Error("Expected disabled calendar in agent snapshot");
    const refused = await act(() =>
      agent.act({ steps: [{ ref: disabledCal.ref, action: "setValue", args: ["2026-10-20"] }] }),
    );
    expect(refused.ok).toBe(false);
  });

  test("passes a function className to every part", () => {
    render(
      <Calendar today="2026-10-16" defaultMonth="2026-10" className={() => "fn-root"}>
        <CalendarPrevious className={() => "fn-previous"} />
        <CalendarHeading className={() => "fn-heading"} />
        <CalendarMonthSelect className={() => "fn-month-select"} />
        <CalendarYearSelect className={() => "fn-year-select"} />
        <CalendarNext className={() => "fn-next"} />
        <CalendarGrid className={() => "fn-grid"}>
          <CalendarWeekdays>
            {(index) => <CalendarWeekday key={index} index={index} className={() => "fn-weekday"} />}
          </CalendarWeekdays>
          <CalendarWeeks>
            {(day) => (
              <CalendarDay
                key={day.date}
                value={day.date}
                className={(state) => (state.today ? "fn-day" : undefined)}
              />
            )}
          </CalendarWeeks>
        </CalendarGrid>
      </Calendar>,
    );

    const parts = [
      "root", "heading", "previous", "next", "month-select", "year-select", "grid", "weekday",
      "day",
    ];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });
});
