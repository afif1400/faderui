import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Menu,
  Menubar,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@/components/ui/menubar";

afterEach(cleanup);

describe("Menubar", () => {
  test("passes axe, supports roving keyboard focus and open handoff, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const actions: string[] = [];

    const { container, getByRole, queryByRole } = render(
      <Menubar aria-label="Workspace">
        <Menu onAction={(value) => actions.push(value)}>
          <MenuTrigger>File</MenuTrigger>
          <MenuContent>
            <MenuItem value="new">New file</MenuItem>
            <MenuItem value="save">Save</MenuItem>
          </MenuContent>
        </Menu>
        <Menu onAction={(value) => actions.push(value)}>
          <MenuTrigger>Edit</MenuTrigger>
          <MenuContent>
            <MenuItem value="copy">Copy</MenuItem>
            <MenuItem value="paste">Paste</MenuItem>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger disabled>Share</MenuTrigger>
          <MenuContent>
            <MenuItem value="invite">Invite</MenuItem>
          </MenuContent>
        </Menu>
      </Menubar>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const fileTrigger = getByRole("menuitem", { name: "File" });
    const editTrigger = getByRole("menuitem", { name: "Edit" });

    act(() => {
      fileTrigger.focus();
    });
    expect(document.activeElement).toBe(fileTrigger);

    // ArrowRight moves roving focus to Edit trigger
    fireEvent.keyDown(fileTrigger, { key: "ArrowRight" });
    expect(document.activeElement).toBe(editTrigger);

    // ArrowDown opens Edit menu
    fireEvent.keyDown(editTrigger, { key: "ArrowDown" });
    expect(getByRole("menu")).toBeTruthy();
    expect(getByRole("menuitem", { name: "Copy" })).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);

    // Escape closes menu and returns focus to Edit trigger
    fireEvent.keyDown(getByRole("menu"), { key: "Escape" });
    expect(queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(editTrigger);

    // Agent snapshot includes the bar's menus and can open/close them
    const snap = agent.snapshot();
    const fileEntry = snap.find((item) => item.component === "menu" && item.label === "File");
    if (!fileEntry) throw new Error("Expected File menu in agent snapshot");

    const opened = await act(() =>
      agent.act({ steps: [{ ref: fileEntry.ref, action: "open" }] }),
    );
    expect(opened.ok).toBe(true);
    expect(getByRole("menuitem", { name: "New file" })).toBeTruthy();

    fireEvent.click(getByRole("menuitem", { name: "New file" }));
    expect(actions).toEqual(["new"]);
    expect(queryByRole("menu")).toBeNull();
  });

  test("takes className as a function of the state", () => {
    const { getByRole } = render(
      <Menubar aria-label="Editor" className={(state) => `fn-${state.orientation}`}>
        <Menu>
          <MenuTrigger>File</MenuTrigger>
        </Menu>
      </Menubar>,
    );

    expect(getByRole("menubar").classList.contains("fn-horizontal")).toBe(true);
    expect(getByRole("menubar").classList.contains("rounded-full")).toBe(true);
  });
});
