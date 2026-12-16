import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import { createInputController, Input, InputClear, InputGroup } from "@/components/ui/input";

afterEach(cleanup);

describe("Input", () => {
  test("passes axe, clears on button press, and updates via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <Field name="website">
        <FieldLabel>Website</FieldLabel>
        <InputGroup>
          <Input defaultValue="example.com" />
          <InputClear />
        </InputGroup>
      </Field>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const textbox = getByRole("textbox", { name: "Website" }) as HTMLInputElement;
    expect(textbox.value).toBe("example.com");

    const entry = agent.snapshot().find((item) => item.component === "input" && item.label === "Website");
    if (!entry) throw new Error("Expected Website input in agent snapshot");

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setValue", args: ["docs.example.com"] }] }),
    );
    expect(setRes.ok).toBe(true);
    expect(textbox.value).toBe("docs.example.com");

    fireEvent.click(getByRole("button", { name: "Clear input" }));
    expect(textbox.value).toBe("");
  });

  test("takes className as a function of the state on every part", () => {
    render(
      <InputGroup className={() => "fn-group"}>
        <Input aria-label="Search" defaultValue="spring" className={() => "fn-input"} />
        <InputClear className={() => "fn-clear"} />
      </InputGroup>,
    );

    const parts = ["group", "input", "clear"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("exports the controller factory its `controller` prop asks for", () => {
    const controller = createInputController();
    const { getByRole } = render(<Input aria-label="Website" controller={controller} />);
    act(() => {
      controller.setValue("faderui");
    });
    expect((getByRole("textbox") as HTMLInputElement).value).toBe("faderui");
  });
});
