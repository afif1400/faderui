import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import { TimeInput } from "@/components/ui/time-input";

afterEach(cleanup);

describe("TimeInput", () => {
  test("passes axe, supports 12h and 24h clocks, keyboard stepping, and UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Field name="meeting">
          <FieldLabel>Meeting time</FieldLabel>
          <TimeInput locale="en-US" hourCycle={12} defaultValue="09:30" />
        </Field>

        <Field name="deploy">
          <FieldLabel>Deploy window</FieldLabel>
          <TimeInput
            locale="en-US"
            hourCycle={24}
            granularity="second"
            defaultValue="18:45:30"
          />
        </Field>

        <Field name="locked">
          <FieldLabel>Locked time</FieldLabel>
          <TimeInput locale="en-US" hourCycle={24} defaultValue="10:00" disabled />
        </Field>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const meetingGroup = getByRole("group", { name: "Meeting time" });
    const minuteSpin = within(meetingGroup).getByRole("spinbutton", {
      name: /minute/i,
    }) as HTMLInputElement;
    expect(minuteSpin.value).toBe("30");

    act(() => {
      minuteSpin.focus();
    });
    fireEvent.keyDown(minuteSpin, { key: "ArrowUp" });
    expect(minuteSpin.value).toBe("31");

    const deployGroup = getByRole("group", { name: "Deploy window" });
    const secondSpin = within(deployGroup).getByRole("spinbutton", {
      name: /second/i,
    }) as HTMLInputElement;
    expect(secondSpin.value).toBe("30");

    const snap = agent.snapshot();
    const meetingEntry = snap.find(
      (item) => item.component === "time-input" && item.label === "Meeting time",
    );
    if (!meetingEntry) throw new Error("Expected Meeting time time-input in agent snapshot");

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: meetingEntry.ref, action: "setValue", args: ["14:15"] }] }),
    );
    expect(setRes.ok).toBe(true);
    expect(minuteSpin.value).toBe("15");

    const lockedEntry = snap.find(
      (item) => item.component === "time-input" && item.label === "Locked time",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked time", action: "setValue", args: ["12:00"] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });
});
