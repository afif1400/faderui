import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@/components/ui/number-input";

afterEach(cleanup);

describe("NumberInput", () => {
  test("passes axe, steps via keyboard and buttons, and updates via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <Field name="seats">
        <FieldLabel>Team seats</FieldLabel>
        <NumberInput defaultValue={2} min={1} max={10}>
          <NumberInputGroup>
            <NumberInputDecrement />
            <NumberInputControl />
            <NumberInputIncrement />
          </NumberInputGroup>
        </NumberInput>
      </Field>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const input = getByRole("textbox", { name: "Team seats" }) as HTMLInputElement;
    expect(input.value).toBe("2");

    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input.value).toBe("3");

    const dec = getByRole("button", { name: "Decrease value" });
    fireEvent.click(dec);
    expect(input.value).toBe("2");

    const entry = agent
      .snapshot()
      .find((item) => item.component === "number-input");
    if (!entry) throw new Error("Expected number-input in agent snapshot");

    const incRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "increment", args: [] }] }),
    );
    expect(incRes.ok).toBe(true);
    expect(input.value).toBe("3");

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setValue", args: [8] }] }),
    );
    expect(setRes.ok).toBe(true);
    expect(input.value).toBe("8");

    const decRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "decrement", args: [] }] }),
    );
    expect(decRes.ok).toBe(true);
    expect(input.value).toBe("7");
  });
});
