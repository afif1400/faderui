import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

afterEach(cleanup);

const OPTIONS = [
  { value: "spring-press", label: "Spring press" },
  { value: "popup-spring", label: "Popup spring" },
  { value: "ease-out", label: "Ease out" },
];

describe("Select", () => {
  test("passes axe and selects options cleanly through the UI SDK agent bridge", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <Field name="preset">
        <FieldLabel>Motion preset</FieldLabel>
        <Select items={OPTIONS} defaultValue="spring-press">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>,
    );

    expect((await axe(container)).violations).toEqual([]);
    const trigger = getByRole("combobox", { name: "Motion preset" });
    expect(trigger.textContent).toContain("Spring press");

    const snap = agent.snapshot();
    const selectEntry = snap.find((item) => item.component === "select");
    if (!selectEntry) throw new Error("Expected select in agent snapshot");

    const opened = await act(() =>
      agent.act({ steps: [{ ref: selectEntry.ref, action: "setOpen", args: [true] }] }),
    );
    expect(opened.ok).toBe(true);
    expect((await axe(container)).violations).toEqual([]);

    const res = await act(() =>
      agent.act({ steps: [{ ref: selectEntry.ref, action: "setValue", args: ["ease-out"] }] }),
    );
    expect(res.ok).toBe(true);
    expect(trigger.textContent).toContain("Ease out");
  });
});
