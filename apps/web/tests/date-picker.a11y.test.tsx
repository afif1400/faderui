import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
} from "@/components/ui/date-picker";
import { Field, FieldLabel } from "@/components/ui/field";

afterEach(cleanup);

describe("DatePicker", () => {
  test("passes axe closed and open, supports Escape dismissal, clear action, and UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole, queryByRole } = render(
      <div>
        <Field name="due">
          <FieldLabel>Due date</FieldLabel>
          <DatePicker defaultValue="2026-10-16" today="2026-10-16">
            <DatePickerInput />
            <DatePickerClear />
            <DatePickerTrigger />
            <DatePickerHint />
            <DatePickerContent />
          </DatePicker>
        </Field>

        <Field name="locked">
          <FieldLabel>Locked date</FieldLabel>
          <DatePicker disabled defaultValue="2026-10-16" today="2026-10-16">
            <DatePickerInput />
            <DatePickerTrigger />
            <DatePickerContent />
          </DatePicker>
        </Field>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);
    expect(queryByRole("dialog")).toBeNull();

    const snap = agent.snapshot();
    const dueEntry = snap.find(
      (item) => item.component === "date-picker" && item.label === "Due date",
    );
    if (!dueEntry) throw new Error("Expected Due date date-picker in agent snapshot");

    const openRes = await act(() =>
      agent.act({ steps: [{ ref: dueEntry.ref, action: "setOpen", args: [true] }] }),
    );
    expect(openRes.ok).toBe(true);
    const dialog = getByRole("dialog");
    expect(dialog).toBeTruthy();
    expect((await axe(document.body, { rules: { region: { enabled: false } } })).violations).toEqual([]);

    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(queryByRole("dialog")).toBeNull();

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: dueEntry.ref, action: "setValue", args: ["2026-11-20"] }] }),
    );
    expect(setRes.ok).toBe(true);
    const dueInput = getByRole("textbox", { name: "Due date" }) as HTMLInputElement;
    expect(dueInput.value).toBe("11/20/2026");

    const clearBtn = getByRole("button", { name: "Clear date" });
    fireEvent.click(clearBtn);
    expect(dueInput.value).toBe("");

    const lockedEntry = snap.find(
      (item) => item.component === "date-picker" && item.label === "Locked date",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked date", action: "setValue", args: ["2026-12-01"] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });

  test("passes a function className to every part", () => {
    render(
      <DatePicker defaultOpen defaultValue="2026-10-16" today="2026-10-16" className={() => "fn-root"}>
        <DatePickerInput aria-label="Due" className={() => "fn-input"} />
        <DatePickerClear className={() => "fn-clear"} />
        <DatePickerTrigger className={() => "fn-trigger"} />
        <DatePickerHint className={() => "fn-hint"} />
        <DatePickerContent className={() => "fn-content"}>
          <DatePickerPreset value="2026-10-17" className={() => "fn-preset"}>
            Tomorrow
          </DatePickerPreset>
        </DatePickerContent>
      </DatePicker>,
    );

    const parts = ["root", "input", "trigger", "clear", "hint", "content", "preset"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("names both of your own range inputs, and keeps the name a field gives", () => {
    const { container, getByRole } = render(
      <div>
        <DatePicker mode="range" labels={{ startDate: "From day", endDate: "To day" }}>
          <DatePickerInput />
          <DatePickerInput end />
        </DatePicker>
        <DatePicker>
          <DatePickerInput />
        </DatePicker>
        <Field>
          <FieldLabel>Trip</FieldLabel>
          <DatePicker mode="range">
            <DatePickerInput />
            <DatePickerInput end />
          </DatePicker>
        </Field>
      </div>,
    );

    const names = [...container.querySelectorAll('[data-slot="date-picker-input"]')].map((input) =>
      input.getAttribute("aria-label"),
    );
    expect(names).toEqual(["From day", "To day", null, null, "End date"]);
    expect(getByRole("textbox", { name: "Trip" })).toBeTruthy();
  });

  test("uses a trigger label that equals the English default", () => {
    const { container } = render(
      <div>
        <DatePicker mode="range" labels={{ trigger: "Choose date" }} />
        <DatePicker mode="range">
          <DatePickerTrigger labels={{ trigger: "Choose date" }} />
        </DatePicker>
        <DatePicker mode="range" />
      </div>,
    );
    const names = [...container.querySelectorAll('[data-slot="date-picker-trigger"]')].map(
      (trigger) => trigger.getAttribute("aria-label"),
    );
    expect(names).toEqual(["Choose date", "Choose date", "Choose dates"]);
  });
});
