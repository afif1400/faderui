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
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuHint,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuSeparator,
  TriggerMenuStatus,
  type TriggerMenuDataItem,
} from "@/components/ui/trigger-menu";
import { getComponentProps } from "@/lib/props-extractor";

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

  test("takes className as a function of its state on every part", () => {
    const menu = createTriggerMenuController();
    render(
      <TriggerMenu
        controller={menu}
        triggers={[{ char: "@", type: "mention", items: PEOPLE }]}
      >
        <TriggerMenuInput
          aria-label="Message"
          className={(state) => (state.open ? "fn-input-open" : "fn-input")}
        />
        <TriggerMenuStatus className={() => "fn-status"} />
        <TriggerMenuContent className={() => "fn-content"}>
          <TriggerMenuEmpty className={() => "fn-empty"}>No matches</TriggerMenuEmpty>
          <TriggerMenuList className={() => "fn-list"}>
            <TriggerMenuGroup className={() => "fn-group"}>
              <TriggerMenuGroupLabel className={() => "fn-group-label"}>People</TriggerMenuGroupLabel>
              <TriggerMenuItem value="hollis" label="Hollis Grant" className={() => "fn-item"}>
                <TriggerMenuItemIcon className={() => "fn-item-icon"} />
                Hollis Grant
              </TriggerMenuItem>
            </TriggerMenuGroup>
            <TriggerMenuSeparator className={() => "fn-separator"} />
          </TriggerMenuList>
        </TriggerMenuContent>
      </TriggerMenu>,
    );
    act(() => {
      (document.querySelector(".fn-input") as HTMLElement).focus();
      void menu.open({ trigger: "@" });
    });
    expect(document.querySelector(".fn-input-open")?.className).toContain("rounded-2xl");
    for (const part of [
      "status",
      "content",
      "empty",
      "list",
      "group",
      "group-label",
      "item",
      "item-icon",
      "separator",
    ]) {
      const element = document.querySelector(`.fn-${part}`);
      expect(element?.getAttribute("data-slot")).toBe(`trigger-menu-${part}`);
      expect(element?.classList.length).toBeGreaterThan(1);
    }
  });

  test("takes className as a function on the argument hint", () => {
    render(
      <TriggerMenu
        triggers={[
          {
            char: "/",
            items: [{ value: "m", label: "model", arguments: [{ name: "name", hint: "<name>" }] }],
          },
        ]}
      >
        <TriggerMenuInput aria-label="Command" />
        <TriggerMenuHint className={() => "fn-hint"} />
        <TriggerMenuContent />
      </TriggerMenu>,
    );
    const input = document.querySelector("textarea") as HTMLTextAreaElement;
    act(() => {
      input.focus();
      fireEvent.compositionStart(input);
      input.value = "/mo";
      input.setSelectionRange(3, 3);
      fireEvent.compositionEnd(input);
    });
    act(() => {
      fireEvent.keyDown(input, { key: "Tab" });
    });
    const hint = document.querySelector(".fn-hint");
    expect(hint?.textContent).toContain("<name>");
    expect(hint?.className).toContain("select-none");
  });

  test("documents the default gap the component really uses", () => {
    const content = getComponentProps("components/ui/trigger-menu.tsx").find(
      (component) => component.displayName === "TriggerMenuContent",
    );
    const sideOffset = content?.props.find((prop) => prop.name === "sideOffset");
    expect(sideOffset?.defaultValue).toBe("6");
    expect(sideOffset?.description).not.toContain("4");
  });
});
