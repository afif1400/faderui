import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Checkbox, CheckboxGroup, CheckboxIndicator } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";

afterEach(cleanup);

describe("Checkbox", () => {
  test("passes axe, handles indeterminate parent group, keyboard focus, and UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Field>
          <FieldLabel>Accept release policy</FieldLabel>
          <Checkbox />
        </Field>

        <Field disabled>
          <FieldLabel>Locked audit log</FieldLabel>
          <Checkbox defaultChecked />
        </Field>

        <CheckboxGroup
          aria-label="Channels"
          defaultValue={["email"]}
          allValues={["email", "sms"]}
        >
          <Label>
            <Checkbox parent />
            Select all
          </Label>
          <Label>
            <Checkbox value="email" />
            Email
          </Label>
          <Label>
            <Checkbox value="sms" />
            SMS
          </Label>
        </CheckboxGroup>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const policy = getByRole("checkbox", { name: "Accept release policy" });
    expect(policy.getAttribute("aria-checked")).toBe("false");

    act(() => {
      policy.focus();
    });
    expect(document.activeElement).toBe(policy);
    fireEvent.click(policy);
    expect(policy.getAttribute("aria-checked")).toBe("true");

    const parentBox = getByRole("checkbox", { name: "Select all" });
    expect(parentBox.getAttribute("aria-checked")).toBe("mixed");
    fireEvent.click(parentBox);
    expect(parentBox.getAttribute("aria-checked")).toBe("true");

    const snap = agent.snapshot();
    const policyEntry = snap.find(
      (item) => item.component === "checkbox" && item.label === "Accept release policy",
    );
    if (!policyEntry) throw new Error("Expected Accept release policy checkbox in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: policyEntry.ref, action: "setChecked", args: [false] }] }),
    );
    expect(res.ok).toBe(true);
    expect(policy.getAttribute("aria-checked")).toBe("false");

    const groupEntry = snap.find(
      (item) => item.component === "checkbox" && item.label === "Channels",
    );
    if (!groupEntry) throw new Error("Expected Channels checkbox-group in agent snapshot");

    const groupRes = await act(() =>
      agent.act({ steps: [{ ref: groupEntry.ref, action: "setValue", args: [["sms"]] }] }),
    );
    expect(groupRes.ok).toBe(true);
    expect(getByRole("checkbox", { name: "SMS" }).getAttribute("aria-checked")).toBe("true");
    expect(getByRole("checkbox", { name: "Email" }).getAttribute("aria-checked")).toBe("false");

    const lockedEntry = snap.find(
      (item) => item.component === "checkbox" && item.label === "Locked audit log",
    );
    const refused = await act(() =>
      agent.act({
        steps: [
          { ref: lockedEntry?.ref ?? "Locked audit log", action: "setChecked", args: [false] },
        ],
      }),
    );
    expect(refused.ok).toBe(false);
  });

  test("passes a function className to every part", () => {
    render(
      <CheckboxGroup aria-label="Channels" className={() => "fn-group"}>
        <Checkbox aria-label="Email" value="email" defaultChecked className={() => "fn-root"}>
          <CheckboxIndicator keepMounted className={() => "fn-indicator"} />
        </Checkbox>
      </CheckboxGroup>,
    );

    const parts = ["group", "root", "indicator"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("hides its own icon while unchecked with keepMounted, and keeps custom children visible", () => {
    const { getByRole, getByText } = render(
      <div>
        <Checkbox aria-label="Own icon">
          <CheckboxIndicator keepMounted />
        </Checkbox>
        <Checkbox aria-label="Custom icon">
          <CheckboxIndicator keepMounted>{(state) => (state.checked ? "on" : "off")}</CheckboxIndicator>
        </Checkbox>
      </div>,
    );

    const indicator = getByRole("checkbox", { name: "Own icon" }).querySelector(
      '[data-slot="checkbox-indicator"]',
    );
    expect(indicator?.hasAttribute("data-unchecked")).toBe(true);
    expect(indicator?.classList.contains("data-unchecked:opacity-0")).toBe(true);
    expect(getByText("off").classList.contains("data-unchecked:opacity-0")).toBe(false);

    fireEvent.click(getByRole("checkbox", { name: "Own icon" }));
    expect(indicator?.hasAttribute("data-unchecked")).toBe(false);
  });
});
