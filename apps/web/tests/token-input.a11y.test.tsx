import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  createTokenInputController,
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  TokenInputTokenRemove,
  type TokenInputValue,
} from "@/components/ui/token-input";
import { tickSound } from "@/lib/sounds/tick";

afterEach(cleanup);

const INITIAL_VALUE: TokenInputValue = [
  "Explain ",
  { type: "file", value: "src/routes.ts", label: "routes.ts" },
];

describe("TokenInput", () => {
  test("passes axe, renders tokens, and supports UI SDK agent actions", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <Field name="prompt">
        <FieldLabel>Prompt</FieldLabel>
        <TokenInput
          defaultValue={INITIAL_VALUE}
          renderToken={(token) => (
            <TokenInputToken>
              {token.label}
              <TokenInputTokenRemove />
            </TokenInputToken>
          )}
        >
          <TokenInputEditor placeholder="Ask anything..." />
        </TokenInput>
      </Field>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const editor = getByRole("textbox", { name: "Prompt" });
    expect(editor.textContent).toContain("routes.ts");

    const entry = agent
      .snapshot()
      .find((item) => item.component === "token-input");
    if (!entry) throw new Error("Expected token-input in agent snapshot");

    const insertRes = await act(() =>
      agent.act({
        steps: [
          {
            ref: entry.ref,
            action: "insert",
            args: [
              { type: "mention", value: "hollis", label: "Hollis Grant" },
              { at: "end" },
            ],
          },
        ],
      }),
    );
    expect(insertRes.ok).toBe(true);
    expect(editor.textContent).toContain("Hollis Grant");
    expect((await axe(container)).violations).toEqual([]);

    const clearRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "clear", args: [] }] }),
    );
    expect(clearRes.ok).toBe(true);
    expect(editor.getAttribute("data-empty")).not.toBeNull();
  });

  test("takes className as a function of its state on every part", () => {
    const { container } = render(
      <TokenInput
        aria-label="Styled"
        defaultValue={INITIAL_VALUE}
        renderToken={(token) => (
          <TokenInputToken className={() => "fn-token"}>
            {token.label}
            <TokenInputTokenRemove className={() => "fn-remove"} />
          </TokenInputToken>
        )}
      >
        <TokenInputEditor
          aria-label="Styled"
          className={(state) => (state.empty ? "fn-editor-empty" : "fn-editor-filled")}
        />
      </TokenInput>,
    );
    expect(container.querySelector(".fn-editor-filled")?.className).toContain("rounded-2xl");
    expect(container.querySelector(".fn-token")?.className).toContain("inline-flex");
    expect(container.querySelector(".fn-remove")?.className).toContain("size-4");
  });

  test.each([
    ["uncontrolled", false],
    ["controlled", true],
  ])("plays its sound once for each inserted or removed token when %s", async (_name, controlled) => {
    const play = spyOn(tickSound, "play").mockImplementation(() => {});
    const agent = createAgent();
    const controller = createTokenInputController();
    let refuse = false;

    function Demo() {
      const [value, setValue] = useState<TokenInputValue>(INITIAL_VALUE);
      return (
        <TokenInput
          sound
          controller={controller}
          {...(controlled ? { value } : { defaultValue: INITIAL_VALUE })}
          onValueChange={(next, details) => {
            if (refuse) details.cancel();
            else setValue(next);
          }}
          renderToken={(token) => (
            <TokenInputToken>
              {token.label}
              <TokenInputTokenRemove />
            </TokenInputToken>
          )}
        >
          <TokenInputEditor aria-label="Prompt" />
        </TokenInput>
      );
    }

    const { getByRole, getAllByTitle } = render(<Demo />);
    const editor = getByRole("textbox", { name: "Prompt" });

    // Text alone is silent, and so is mounting with a token.
    act(() => {
      controller.insert("plain ");
    });
    expect(editor.textContent).toContain("plain");
    expect(play).toHaveBeenCalledTimes(0);

    act(() => {
      controller.insert({ id: "ann", type: "mention", value: "ann", label: "Ann" }, { at: "end" });
    });
    expect(editor.textContent).toContain("Ann");
    expect(play).toHaveBeenCalledTimes(1);

    act(() => {
      controller.removeToken("ann");
    });
    expect(editor.textContent).not.toContain("Ann");
    expect(play).toHaveBeenCalledTimes(2);

    const entry = agent.snapshot().find((item) => item.component === "token-input");
    if (!entry) throw new Error("Expected token-input in agent snapshot");
    const inserted = await act(() =>
      agent.act({
        steps: [
          {
            ref: entry.ref,
            action: "insert",
            args: [{ type: "mention", value: "kofi", label: "Kofi" }, { at: "end" }],
          },
        ],
      }),
    );
    expect(inserted.ok).toBe(true);
    expect(play).toHaveBeenCalledTimes(3);

    // A refused change stays silent.
    refuse = true;
    fireEvent.click(getAllByTitle("Remove token")[0] as HTMLElement);
    expect(editor.textContent).toContain("routes.ts");
    expect(play).toHaveBeenCalledTimes(3);

    refuse = false;
    fireEvent.click(getAllByTitle("Remove token")[0] as HTMLElement);
    expect(editor.textContent).not.toContain("routes.ts");
    expect(play).toHaveBeenCalledTimes(4);

    // The first Backspace deletes the space after the token, the second the token.
    act(() => {
      controller.focus({ at: "end" });
    });
    for (const ticks of [4, 5]) {
      fireEvent(
        editor,
        new InputEvent("beforeinput", {
          inputType: "deleteContentBackward",
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(play).toHaveBeenCalledTimes(ticks);
    }
    expect(editor.textContent).not.toContain("Kofi");
    play.mockRestore();
  });
});
