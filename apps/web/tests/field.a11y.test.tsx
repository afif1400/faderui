import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

afterEach(cleanup);

describe("Field", () => {
  test("wires label, description, and invalid error state cleanly and works with agent", async () => {
    const agent = createAgent();

    const { container, getByRole, getByText } = render(
      <FieldSet>
        <FieldLegend>Profile</FieldLegend>
        <FieldGroup>
          <Field name="handle" invalid>
            <FieldLabel required>Handle</FieldLabel>
            <Input defaultValue="" />
            <FieldDescription>Public workspace slug.</FieldDescription>
            <FieldError match>Handle is already taken.</FieldError>
          </Field>
        </FieldGroup>
      </FieldSet>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const textbox = getByRole("textbox", { name: /Handle/ }) as HTMLInputElement;
    expect(textbox.getAttribute("aria-invalid")).toBe("true");
    expect(getByText("Handle is already taken.")).toBeTruthy();

    const entry = agent.snapshot().find((item) => item.component === "input");
    if (!entry) throw new Error("Expected input in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setValue", args: ["fader"] }] }),
    );
    expect(res.ok).toBe(true);
    expect(textbox.value).toBe("fader");
  });
});
