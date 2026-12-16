import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, createEvent, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@/components/ui/password-input";

afterEach(cleanup);

describe("PasswordInput", () => {
  test("passes axe hidden and revealed, toggles visibility, and works via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByLabelText, getByRole } = render(
      <Field name="password">
        <FieldLabel>Password</FieldLabel>
        <PasswordInput defaultValue="maple-orbit-42">
          <PasswordInputControl />
          <PasswordInputToggle />
        </PasswordInput>
        <FieldDescription>Use at least 8 characters.</FieldDescription>
      </Field>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const input = getByLabelText("Password") as HTMLInputElement;
    const toggle = getByRole("button", { name: "Show password" });
    expect(input.type).toBe("password");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(toggle);
    expect(input.type).toBe("text");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect((await axe(container)).violations).toEqual([]);

    const entry = agent
      .snapshot()
      .find((item) => item.component === "password-input");
    if (!entry) throw new Error("Expected password-input in agent snapshot");

    const hideRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setVisible", args: [false] }] }),
    );
    expect(hideRes.ok).toBe(true);
    expect(input.type).toBe("password");

    const setRes = await act(() =>
      agent.act({
        steps: [{ ref: entry.ref, action: "setValue", args: ["new-passphrase-99"] }],
      }),
    );
    expect(setRes.ok).toBe(true);
    expect(input.value).toBe("new-passphrase-99");

    const toggleRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "toggleVisible", args: [] }] }),
    );
    expect(toggleRes.ok).toBe(true);
    expect(input.type).toBe("text");
  });

  test("takes className as a function of its state on every part", () => {
    render(
      <PasswordInput className={() => "fn-root"}>
        <PasswordInputControl aria-label="Password" className={() => "fn-control"} />
        <PasswordInputToggle className={() => "fn-toggle"} />
      </PasswordInput>,
    );

    for (const part of ["root", "control", "toggle"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });

  test("labels.capsLock is announced when Caps Lock is on while typing", async () => {
    const { getByLabelText } = render(
      <PasswordInput>
        <PasswordInputControl aria-label="Password" />
        <PasswordInputToggle labels={{ capsLock: "Feststelltaste ist an" }} />
      </PasswordInput>,
    );
    const input = getByLabelText("Password");
    expect(document.body.textContent).not.toContain("Feststelltaste ist an");

    const press = createEvent.keyDown(input, { key: "A" });
    Object.defineProperty(press, "getModifierState", {
      value: (name: string) => name === "CapsLock",
    });
    fireEvent(input, press);

    await waitFor(() => {
      const spoken = [...document.querySelectorAll("[aria-live]")].map((el) => el.textContent);
      expect(spoken.join(" ")).toContain("Feststelltaste ist an");
    });
  });
});
