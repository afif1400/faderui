import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldControl, FieldLabel } from "@/components/ui/field";
import {
  createTriggerMenuController,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
  type TriggerMenuDataItem,
} from "@/components/ui/trigger-menu";

afterEach(cleanup);

const PEOPLE = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Ines Moreau" },
  { value: "kofi", label: "Kofi Mensah" },
];

describe("TriggerMenu", () => {
  test("passes axe closed and open, selects suggestions via keyboard, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const menu = createTriggerMenuController();

    const { container, getByRole, queryByRole } = render(
      <TriggerMenu
        controller={menu}
        triggers={[{ char: "@", type: "mention", items: PEOPLE }]}
      >
        <Field name="message">
          <FieldLabel>Message</FieldLabel>
          <FieldControl
            className="h-auto"
            render={<TriggerMenuInput placeholder="Type @ to mention..." />}
          />
        </Field>
        <TriggerMenuStatus visuallyHidden />
        <TriggerMenuContent>
          <TriggerMenuEmpty>No matches</TriggerMenuEmpty>
          <TriggerMenuList>
            {(state) =>
              (state.items as TriggerMenuDataItem[]).map((item) => (
                <TriggerMenuItem
                  key={item.value}
                  value={item.value}
                  label={item.label}
                >
                  {item.label}
                </TriggerMenuItem>
              ))
            }
          </TriggerMenuList>
        </TriggerMenuContent>
      </TriggerMenu>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const textbox = getByRole("textbox", {
      name: "Message",
    }) as HTMLTextAreaElement;

    // Open the trigger menu at the caret via its controller.
    let closedPromise: ReturnType<typeof menu.open> | undefined;
    act(() => {
      textbox.focus();
      closedPromise = menu.open({ trigger: "@" });
    });

    const listbox = getByRole("listbox");
    expect(listbox.textContent).toContain("Hollis Grant");
    expect((await axe(container)).violations).toEqual([]);

    // Navigate with ArrowDown and choose with Enter.
    act(() => {
      fireEvent.keyDown(textbox, { key: "ArrowDown" });
      fireEvent.keyDown(textbox, { key: "Enter" });
    });
    expect(textbox.value).toContain("@Ines Moreau");
    expect(queryByRole("listbox")).toBeNull();
    expect(await closedPromise).toBeDefined();

    // Agent bridge check: insert text at caret and verify setOpen via agent.
    const entry = agent
      .snapshot()
      .find((item) => item.component === "trigger-menu");
    if (!entry) throw new Error("Expected trigger-menu in agent snapshot");

    const insertRes = await act(() =>
      agent.act({
        steps: [{ ref: entry.ref, action: "insert", args: ["@Kofi Mensah "] }],
      }),
    );
    expect(insertRes.ok).toBe(true);
    expect(textbox.value).toContain("@Kofi Mensah");
  });
});
