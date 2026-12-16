import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import { TimeInput, TimeInputSegment, timeInputMessages } from "@/components/ui/time-input";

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

  test("takes className as a function of its state on both parts", () => {
    const { container } = render(
      <TimeInput
        aria-label="Styled"
        locale="en-US"
        defaultValue="09:30"
        disabled
        className={(state) => (state.disabled ? "fn-root-disabled" : "fn-root")}
      >
        {({ segments }) =>
          segments.map((segment) => (
            <TimeInputSegment
              key={segment.key}
              segment={segment}
              className={() => `fn-segment-${segment.type}`}
            />
          ))
        }
      </TimeInput>,
    );
    expect(container.querySelector(".fn-root-disabled")?.className).toContain("inline-flex");
    expect(container.querySelector(".fn-segment-hour")?.className).toContain("tabular-nums");
    expect(container.querySelector(".fn-segment-literal")?.className).toContain("select-none");
  });

  test("uses a label that equals the English default, and keeps the locale's name for the rest", () => {
    const { getAllByRole } = render(
      <TimeInput aria-label="Start" locale="de" labels={{ hour: timeInputMessages.hour }} />,
    );
    const names = getAllByRole("spinbutton").map((segment) => segment.getAttribute("aria-label"));
    expect(names[0]).toBe(timeInputMessages.hour);
    expect(names[1]).toBe("Minute");
    cleanup();

    const unlabelled = render(<TimeInput aria-label="Start" locale="de" />);
    expect(unlabelled.getAllByRole("spinbutton")[0]?.getAttribute("aria-label")).toBe("Stunde");
  });

  test("exports the names English segments really get", () => {
    const { getAllByRole } = render(
      <TimeInput aria-label="Start" locale="en-US" hourCycle={12} granularity="second" />,
    );
    expect(
      getAllByRole("spinbutton").map((segment) => segment.getAttribute("aria-label")),
    ).toEqual(Object.values(timeInputMessages));
  });
});
