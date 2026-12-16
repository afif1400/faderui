import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  OTPInput,
  OTPInputGroup,
  OTPInputSeparator,
  OTPInputSlot,
} from "@/components/ui/otp-input";

afterEach(cleanup);

describe("OTPInput", () => {
  test("passes axe, commits on completion, and updates via UI SDK agent", async () => {
    const agent = createAgent();
    const committed: string[] = [];

    const { container, getByRole } = render(
      <Field name="code">
        <FieldLabel>Verification code</FieldLabel>
        <OTPInput maxLength={6} onValueCommit={(code) => committed.push(code)}>
          <OTPInputGroup>
            <OTPInputSlot index={0} />
            <OTPInputSlot index={1} />
            <OTPInputSlot index={2} />
          </OTPInputGroup>
          <OTPInputSeparator />
          <OTPInputGroup>
            <OTPInputSlot index={3} />
            <OTPInputSlot index={4} />
            <OTPInputSlot index={5} />
          </OTPInputGroup>
        </OTPInput>
      </Field>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const input = getByRole("textbox", {
      name: "Verification code",
    }) as HTMLInputElement;
    expect(input.value).toBe("");

    const entry = agent
      .snapshot()
      .find((item) => item.component === "otp-input");
    if (!entry) throw new Error("Expected otp-input in agent snapshot");

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setValue", args: ["482913"] }] }),
    );
    expect(setRes.ok).toBe(true);
    expect(input.value).toBe("482913");
    expect(committed).toEqual(["482913"]);
    expect((await axe(container)).violations).toEqual([]);

    const clearRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "clear", args: [] }] }),
    );
    expect(clearRes.ok).toBe(true);
    expect(input.value).toBe("");
  });

  test("takes className as a function of its state on every part", () => {
    render(
      <OTPInput aria-label="Code" maxLength={1} className={() => "fn-root"}>
        <OTPInputGroup className={() => "fn-group"}>
          <OTPInputSlot index={0} className={() => "fn-slot"} />
        </OTPInputGroup>
        <OTPInputSeparator className={() => "fn-separator"} />
      </OTPInput>,
    );

    for (const part of ["root", "group", "slot", "separator"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });
});
