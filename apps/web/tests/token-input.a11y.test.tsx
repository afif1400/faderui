import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  TokenInputTokenRemove,
  type TokenInputValue,
} from "@/components/ui/token-input";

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
});
