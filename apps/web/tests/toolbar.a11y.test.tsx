import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Toggle, ToggleGroup } from "@/components/ui/toggle";
import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarInput,
  ToolbarLink,
  ToolbarSeparator,
} from "@/components/ui/toolbar";

afterEach(cleanup);

describe("Toolbar", () => {
  test("passes axe, supports roving focus across controls, and appears in UI SDK agent snapshot", async () => {
    const agent = createAgent();
    const clicks: string[] = [];

    const { container, getByRole } = render(
      <Toolbar aria-label="Editor tools">
        <ToolbarGroup aria-label="Actions">
          <ToolbarButton onClick={() => clicks.push("undo")}>Undo</ToolbarButton>
          <ToolbarButton disabled onClick={() => clicks.push("redo")}>
            Redo
          </ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToggleGroup multiple defaultValue={["bold"]} aria-label="Format">
          <Toggle value="bold">Bold</Toggle>
          <Toggle value="italic">Italic</Toggle>
        </ToggleGroup>
        <ToolbarSeparator />
        <ToolbarInput aria-label="Find" placeholder="Find" />
        <ToolbarLink href="#help">Help</ToolbarLink>
      </Toolbar>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const undo = getByRole("button", { name: "Undo" });
    const redo = getByRole("button", { name: "Redo" });
    const bold = getByRole("button", { name: "Bold" });

    // Roving arrow navigation across buttons, disabled button, and toggle group
    act(() => {
      undo.focus();
    });
    expect(document.activeElement).toBe(undo);

    fireEvent.keyDown(undo, { key: "ArrowRight" });
    expect(document.activeElement).toBe(redo);
    expect(redo.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(redo);
    expect(clicks).toEqual([]);

    fireEvent.keyDown(redo, { key: "ArrowRight" });
    expect(document.activeElement).toBe(bold);

    fireEvent.click(undo);
    expect(clicks).toEqual(["undo"]);

    // Agent snapshot & act
    const snap = agent.snapshot();
    expect(snap.length).toBeGreaterThan(0);

    const toggleGroupEntry = snap.find(
      (item) => item.component === "toggle" && item.label === "Format",
    );
    if (!toggleGroupEntry) throw new Error("Expected Format toggle group in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: toggleGroupEntry.ref, action: "setValue", args: [["italic"]] }] }),
    );
    expect(res.ok).toBe(true);
    expect(getByRole("button", { name: "Italic" }).getAttribute("aria-pressed")).toBe("true");
  });

  test("takes className as a function of its state on every part", () => {
    const { container } = render(
      <Toolbar aria-label="Styled" className={(state) => `fn-root-${state.orientation}`}>
        <ToolbarGroup aria-label="Group" className={() => "fn-group"}>
          <ToolbarButton
            disabled
            className={(state) => (state.disabled ? "fn-button-disabled" : "fn-button")}
          >
            Undo
          </ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator className={() => "fn-separator"} />
        <ToolbarInput aria-label="Find" className={() => "fn-input"} />
        <ToolbarLink href="#help" className={() => "fn-link"}>
          Help
        </ToolbarLink>
      </Toolbar>,
    );
    expect(container.querySelector(".fn-root-horizontal")?.className).toContain("rounded-3xl");
    expect(container.querySelector(".fn-button-disabled")?.className).toContain("rounded-full");
    for (const part of ["group", "separator", "input", "link"]) {
      const element = container.querySelector(`.fn-${part}`);
      expect(element?.getAttribute("data-slot")).toBe(`toolbar-${part}`);
      expect(element?.classList.length).toBeGreaterThan(1);
    }
  });
});
