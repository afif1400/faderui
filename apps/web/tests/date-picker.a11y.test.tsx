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
});
