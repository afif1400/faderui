import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  type MenuData,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@/components/ui/menu";

afterEach(cleanup);

describe("Menu", () => {
  test("passes axe while open, handles keyboard and context trigger, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const actions: string[] = [];

    const { container, getByRole, queryByRole } = render(
      <div>
        <Menu onAction={(value) => actions.push(value)}>
          <MenuTrigger>Actions</MenuTrigger>
          <MenuContent>
            <MenuGroup>
              <MenuGroupLabel>File</MenuGroupLabel>
              <MenuItem value="rename" shortcut="mod+r">
                Rename
              </MenuItem>
              <MenuItem value="locked" disabled>
                Locked action
              </MenuItem>
              <MenuSub>
                <MenuSubTrigger>Share</MenuSubTrigger>
                <MenuSubContent>
                  <MenuItem value="copy-link">Copy link</MenuItem>
                </MenuSubContent>
              </MenuSub>
            </MenuGroup>
            <MenuSeparator />
            <MenuCheckboxItem value="autosave" defaultChecked>
              <MenuItemIndicator keepMounted />
              Autosave
            </MenuCheckboxItem>
            <MenuRadioGroup name="sort" defaultValue="name">
              <MenuRadioItem value="name">
                <MenuItemIndicator variant="dot" />
                Name
              </MenuRadioItem>
              <MenuRadioItem value="date">
                <MenuItemIndicator variant="dot" />
                Date
              </MenuRadioItem>
            </MenuRadioGroup>
          </MenuContent>
        </Menu>

        <Menu>
          <MenuTrigger disabled>Disabled menu</MenuTrigger>
          <MenuContent>
            <MenuItem value="never">Never</MenuItem>
          </MenuContent>
        </Menu>

        <Menu onAction={(value) => actions.push(`ctx:${value}`)}>
          <MenuContextTrigger tabIndex={0}>Context canvas</MenuContextTrigger>
          <MenuContent>
            <MenuItem value="inspect">Inspect</MenuItem>
          </MenuContent>
        </Menu>
      </div>,
    );

    expect(queryByRole("menu")).toBeNull();

    const snap = agent.snapshot();
    const actionsEntry = snap.find((item) => item.component === "menu" && item.label === "Actions");
    if (!actionsEntry) throw new Error("Expected Actions menu in agent snapshot");

    const opened = await act(() =>
      agent.act({ steps: [{ ref: actionsEntry.ref, action: "open" }] }),
    );
    expect(opened.ok).toBe(true);

    const menuEl = getByRole("menu");
    expect((await axe(container)).violations).toEqual([]);

    // Checkbox toggles while keeping menu open
    const autosave = getByRole("menuitemcheckbox", { name: "Autosave" });
    expect(autosave.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(autosave);
    expect(autosave.getAttribute("aria-checked")).toBe("false");
    expect(queryByRole("menu")).not.toBeNull();

    // Radio selects new option while keeping menu open
    const dateRadio = getByRole("menuitemradio", { name: "Date" });
    fireEvent.click(dateRadio);
    expect(dateRadio.getAttribute("aria-checked")).toBe("true");

    // Disabled item does nothing
    const locked = getByRole("menuitem", { name: "Locked action" });
    fireEvent.click(locked);
    expect(actions).toEqual([]);

    // Escape closes menu
    fireEvent.keyDown(menuEl, { key: "Escape" });
    expect(queryByRole("menu")).toBeNull();

    // Agent can open and run an action
    const reopen = await act(() =>
      agent.act({ steps: [{ ref: actionsEntry.ref, action: "open" }] }),
    );
    expect(reopen.ok).toBe(true);
    const rename = getByRole("menuitem", { name: "Rename" });
    fireEvent.click(rename);
    expect(actions).toContain("rename");
    expect(queryByRole("menu")).toBeNull();

    // Disabled trigger menu refuses agent open
    const disabledEntry = snap.find(
      (item) => item.component === "menu" && item.label === "Disabled menu",
    );
    if (disabledEntry) {
      const refused = await act(() =>
        agent.act({ steps: [{ ref: disabledEntry.ref, action: "open" }] }),
      );
      expect(refused.ok).toBe(false);
    }

    // Context trigger opens on contextmenu event
    const ctxZone = document.querySelector('[data-slot="menu-context-trigger"]');
    if (!ctxZone) throw new Error("Expected context trigger");
    fireEvent.contextMenu(ctxZone, { clientX: 40, clientY: 40 });
    expect(getByRole("menuitem", { name: "Inspect" })).toBeTruthy();
    fireEvent.click(getByRole("menuitem", { name: "Inspect" }));
    expect(actions).toContain("ctx:inspect");
  });

  test("takes className as a function of the state on every part", () => {
    render(
      <div>
        <Menu defaultOpen>
          <MenuTrigger className={(state) => `fn-trigger-${state.open}`}>Actions</MenuTrigger>
          <MenuContent className={() => "fn-content"}>
            <MenuGroup className={() => "fn-group"}>
              <MenuGroupLabel className={() => "fn-label"}>File</MenuGroupLabel>
              <MenuItem value="rename" className={() => "fn-item"}>
                <MenuItemIcon className={() => "fn-icon"}>*</MenuItemIcon>
                Rename <MenuShortcut className={() => "fn-shortcut"}>R</MenuShortcut>
              </MenuItem>
            </MenuGroup>
            <MenuSeparator className={() => "fn-separator"} />
            <MenuCheckboxItem
              value="autosave"
              defaultChecked
              className={(state) => `fn-checkbox-${state.checked}`}
            >
              <MenuItemIndicator className={() => "fn-indicator"} /> Autosave
            </MenuCheckboxItem>
            <MenuRadioGroup name="sort" defaultValue="name" className={() => "fn-radio-group"}>
              <MenuRadioItem value="name" className={() => "fn-radio"}>
                Name
              </MenuRadioItem>
            </MenuRadioGroup>
            <MenuSub defaultOpen>
              <MenuSubTrigger className={() => "fn-sub-trigger"}>Share</MenuSubTrigger>
              <MenuSubContent className={() => "fn-sub-content"}>
                <MenuItem value="email">Email</MenuItem>
              </MenuSubContent>
            </MenuSub>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuContextTrigger className={() => "fn-context"}>Canvas</MenuContextTrigger>
        </Menu>
      </div>,
    );

    const parts = ["trigger-true", "content", "group", "label", "item", "icon", "shortcut", "separator", "checkbox-true", "indicator", "radio-group", "radio", "sub-trigger", "sub-content", "context"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("draws data items with the same markup as composed parts", () => {
    const items: MenuData = [
      { value: "open", label: "Open", shortcut: "mod+o" },
      "Rename",
      { type: "separator" },
      { type: "checkbox", value: "toolbar", label: "Toolbar", defaultChecked: true },
      {
        type: "radio-group",
        name: "sort",
        label: "Sort by",
        defaultValue: "name",
        items: [
          { value: "name", label: "Name" },
          { value: "date", label: "Date" },
        ],
      },
      { type: "group", label: "More", items: [{ value: "delete", label: "Delete", destructive: true }] },
      { type: "submenu", label: "Share", items: ["Email"] },
    ];
    const { getByRole, rerender } = render(
      <Menu defaultOpen items={items}>
        <MenuTrigger>File</MenuTrigger>
      </Menu>,
    );
    const markup = () => getByRole("menu").outerHTML.replace(/ (id|aria-[a-z]+)="[^"]*"/g, "");
    const data = markup();
    expect(data).toContain("Share");

    rerender(
      <Menu key="composed" defaultOpen>
        <MenuTrigger>File</MenuTrigger>
        <MenuContent>
          <MenuItem value="open" shortcut="mod+o">
            Open
          </MenuItem>
          <MenuItem value="Rename">Rename</MenuItem>
          <MenuSeparator />
          <MenuCheckboxItem value="toolbar" defaultChecked>
            <MenuItemIndicator keepMounted />
            Toolbar
          </MenuCheckboxItem>
          <MenuRadioGroup name="sort" defaultValue="name">
            <MenuGroupLabel>Sort by</MenuGroupLabel>
            <MenuRadioItem value="name">
              <MenuItemIndicator variant="dot" />
              Name
            </MenuRadioItem>
            <MenuRadioItem value="date">
              <MenuItemIndicator variant="dot" />
              Date
            </MenuRadioItem>
          </MenuRadioGroup>
          <MenuGroup>
            <MenuGroupLabel>More</MenuGroupLabel>
            <MenuItem value="delete" destructive>
              Delete
            </MenuItem>
          </MenuGroup>
          <MenuSub>
            <MenuSubTrigger>Share</MenuSubTrigger>
            <MenuSubContent>
              <MenuItem value="Email">Email</MenuItem>
            </MenuSubContent>
          </MenuSub>
        </MenuContent>
      </Menu>,
    );
    expect(data).toBe(markup());
  });

  test("leaves data items out when the app places its own MenuContent, however deep", () => {
    function OwnContent() {
      return (
        <MenuContent>
          <MenuItem value="open">My open row</MenuItem>
        </MenuContent>
      );
    }
    const { getAllByRole, getByRole, rerender } = render(
      <Menu key="direct" defaultOpen items={["Open", "Close"]}>
        <MenuTrigger>File</MenuTrigger>
        {OwnContent()}
      </Menu>,
    );
    expect(getAllByRole("menu")).toHaveLength(1);
    expect(getByRole("menuitem").textContent).toBe("My open row");

    rerender(
      <Menu key="wrapped" defaultOpen items={["Open", "Close"]}>
        <MenuTrigger>File</MenuTrigger>
        <OwnContent />
      </Menu>,
    );
    expect(getAllByRole("menu")).toHaveLength(1);
    expect(getByRole("menuitem").textContent).toBe("My open row");
  });
});
