import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

afterEach(cleanup);

describe("Textarea", () => {
  test("passes axe, supports submitShortcut, and updates via UI SDK agent", async () => {
    const agent = createAgent();
    const submitted: string[] = [];

    const { container, getByRole } = render(
      <Field name="notes">
        <FieldLabel>Release notes</FieldLabel>
        <Textarea
          autoResize
          defaultValue="Initial draft"
          submitShortcut="mod+enter"
          onSubmit={(value) => submitted.push(value)}
        />
        <FieldDescription>Press Cmd+Enter or Ctrl+Enter to submit.</FieldDescription>
      </Field>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const textbox = getByRole("textbox", {
      name: "Release notes",
    }) as HTMLTextAreaElement;
    expect(textbox.value).toBe("Initial draft");

    const entry = agent
      .snapshot()
      .find((item) => item.component === "textarea" && item.label === "Release notes");
    if (!entry) throw new Error("Expected Release notes textarea in agent snapshot");

    const setRes = await act(() =>
      agent.act({
        steps: [{ ref: entry.ref, action: "setValue", args: ["Updated release summary"] }],
      }),
    );
    expect(setRes.ok).toBe(true);
    expect(textbox.value).toBe("Updated release summary");

    fireEvent.keyDown(textbox, { key: "Enter", ctrlKey: true });
    expect(submitted).toEqual(["Updated release summary"]);

    const clearRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "clear", args: [] }] }),
    );
    expect(clearRes.ok).toBe(true);
    expect(textbox.value).toBe("");
  });

  test("takes className as a function of its state", () => {
    const { getByRole } = render(
      <Textarea
        aria-label="Styled"
        disabled
        className={(state) => (state.disabled ? "fn-disabled" : "fn-enabled")}
      />,
    );
    const { className } = getByRole("textbox");
    expect(className).toContain("fn-disabled");
    expect(className).toContain("rounded-2xl");
  });
});
