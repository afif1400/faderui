import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { DateInput, DateInputSegment } from "@/components/ui/date-input";
import { Field, FieldLabel } from "@/components/ui/field";

afterEach(cleanup);

describe("DateInput", () => {
  test("passes axe, steps segments with keyboard, flags invalid bounds, and works via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Field name="launch">
          <FieldLabel>Launch date</FieldLabel>
          <DateInput
            locale="en-US"
            defaultValue="2026-10-16"
            min="2026-01-01"
            max="2026-12-31"
          />
        </Field>

        <Field name="locked">
          <FieldLabel>Locked date</FieldLabel>
          <DateInput locale="en-US" defaultValue="2026-10-16" disabled />
        </Field>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const group = getByRole("group", { name: "Launch date" });
    const daySpin = within(group).getByRole("spinbutton", { name: /day/i }) as HTMLInputElement;
    expect(daySpin.value).toBe("16");

    act(() => {
      daySpin.focus();
    });
    fireEvent.keyDown(daySpin, { key: "ArrowUp" });
    expect(daySpin.value).toBe("17");

    const yearSpin = within(group).getByRole("spinbutton", { name: /year/i }) as HTMLInputElement;
    act(() => {
      yearSpin.focus();
    });
    fireEvent.keyDown(yearSpin, { key: "ArrowUp" });
    expect(group.hasAttribute("data-invalid")).toBe(true);

    const snap = agent.snapshot();
    const launchEntry = snap.find(
      (item) => item.component === "date-input" && item.label === "Launch date",
    );
    if (!launchEntry) throw new Error("Expected Launch date date-input in agent snapshot");

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: launchEntry.ref, action: "setValue", args: ["2026-11-04"] }] }),
    );
    expect(setRes.ok).toBe(true);
    expect(group.hasAttribute("data-invalid")).toBe(false);
    expect(daySpin.value).toBe("04");

    const lockedEntry = snap.find(
      (item) => item.component === "date-input" && item.label === "Locked date",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked date", action: "setValue", args: ["2026-12-01"] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });

  test("passes a function className to every part", () => {
    const { container } = render(
      <DateInput aria-label="Launch" locale="en-US" className={() => "fn-root"}>
        {(state) =>
          state.segments.map((segment) => (
            <DateInputSegment key={segment.key} segment={segment} className={() => `fn-${segment.type}`} />
          ))
        }
      </DateInput>,
    );

    const parts = ["root", "month", "day", "year"];
    expect(parts.filter((part) => !container.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("uses a label that equals the English default, and keeps the locale's name for the rest", () => {
    const { getAllByRole } = render(
      <DateInput aria-label="Start" locale="de-DE" labels={{ month: "Month" }} />,
    );
    const names = getAllByRole("spinbutton").map((segment) => segment.getAttribute("aria-label"));
    expect(names).toEqual(["Tag", "Month", "Jahr"]);
  });
});
