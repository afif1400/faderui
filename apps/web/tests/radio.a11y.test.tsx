import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Radio, RadioGroup, RadioIndicator } from "@/components/ui/radio";

afterEach(cleanup);

describe("Radio", () => {
  test("passes axe, navigates with arrow keys skipping disabled items, and supports UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Field>
          <FieldLabel>Shipping speed</FieldLabel>
          <RadioGroup defaultValue="standard">
            <Label>
              <Radio value="standard" />
              Standard
            </Label>
            <Label>
              <Radio value="express" disabled />
              Express
            </Label>
            <Label>
              <Radio value="overnight" />
              Overnight
            </Label>
          </RadioGroup>
        </Field>

        <Field>
          <FieldLabel>Locked tier</FieldLabel>
          <RadioGroup defaultValue="pro" disabled>
            <Label>
              <Radio value="free" />
              Free
            </Label>
            <Label>
              <Radio value="pro" />
              Pro
            </Label>
          </RadioGroup>
        </Field>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const standard = getByRole("radio", { name: "Standard" });
    const overnight = getByRole("radio", { name: "Overnight" });
    expect(standard.getAttribute("aria-checked")).toBe("true");

    act(() => {
      standard.focus();
    });
    expect(document.activeElement).toBe(standard);
    fireEvent.keyDown(standard, { key: "ArrowDown" });
    expect(overnight.getAttribute("aria-checked")).toBe("true");

    const snap = agent.snapshot();
    const shippingEntry = snap.find(
      (item) => item.component === "radio" && item.label === "Shipping speed",
    );
    if (!shippingEntry) throw new Error("Expected Shipping speed radio in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: shippingEntry.ref, action: "setValue", args: ["standard"] }] }),
    );
    expect(res.ok).toBe(true);
    expect(standard.getAttribute("aria-checked")).toBe("true");

    const lockedEntry = snap.find(
      (item) => item.component === "radio" && item.label === "Locked tier",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked tier", action: "setValue", args: ["free"] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });

  test("takes className as a function of its state on every part", () => {
    render(
      <RadioGroup aria-label="Speed" defaultValue="fast" className={() => "fn-group"}>
        <Radio value="fast" aria-label="Fast" className={() => "fn-radio"}>
          <RadioIndicator className={() => "fn-indicator"} />
        </Radio>
      </RadioGroup>,
    );

    for (const part of ["group", "radio", "indicator"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });
});
