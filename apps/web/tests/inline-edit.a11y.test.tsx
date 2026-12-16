import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { InlineEdit, type InlineEditProps } from "@/components/ui/inline-edit";

afterEach(cleanup);

function ControlledInlineEdit() {
  const [value, setValue] = useState("Release v1.1");
  return (
    <div>
      <InlineEdit aria-label="Document title" value={value} onValueChange={setValue} />
      <output data-testid="committed">{value}</output>
    </div>
  );
}

describe("InlineEdit", () => {
  test("passes axe, commits on Enter, cancels immediately on Escape, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const { container, getByTestId } = render(
      <div>
        <ControlledInlineEdit />
        <InlineEdit aria-label="Locked title" disabled defaultValue="Read only" />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const roots = container.querySelectorAll('[data-slot="inline-edit"]');
    const primary = roots[0] as HTMLElement;
    const scoped = within(primary);

    // Click to enter edit mode, type, Escape cancels at once
    fireEvent.click(scoped.getByRole("button", { name: /Document title/ }));
    const inputAfterOpen = scoped.getByRole("textbox", { name: "Document title" });
    expect((await axe(container)).violations).toEqual([]);
    fireEvent.change(inputAfterOpen, { target: { value: "Discarded draft" } });
    fireEvent.keyDown(inputAfterOpen, { key: "Escape" });
    expect(getByTestId("committed").textContent).toBe("Release v1.1");
    expect(scoped.queryByRole("textbox")).toBeNull();

    // Click again, type, Enter commits
    fireEvent.click(scoped.getByRole("button", { name: /Document title/ }));
    const inputSecond = scoped.getByRole("textbox", { name: "Document title" });
    fireEvent.change(inputSecond, { target: { value: "Release v1.2" } });
    fireEvent.keyDown(inputSecond, { key: "Enter" });
    expect(getByTestId("committed").textContent).toBe("Release v1.2");

    // Agent actions
    const snap = agent.snapshot();
    const entries = snap.filter(
      (entry) => entry.component === "inline-edit" && !("offPage" in entry && entry.offPage),
    );
    expect(entries.length).toBe(2);

    const active = entries[0];
    const locked = entries[1];
    if (!active || !locked) throw new Error("Expected two inline-edit entries");
    expect(active.actions).toContain("edit");
    expect(active.actions).toContain("commit");
    expect(active.actions).toContain("cancel");
    expect(active.actions).toContain("setValue");

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "setValue", args: ["Release v2.0"] }] }),
    );
    expect(setRes.ok).toBe(true);
    expect(getByTestId("committed").textContent).toBe("Release v2.0");

    // Refuses empty value when allowEmpty is false
    const emptyRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "setValue", args: ["   "] }] }),
    );
    expect(emptyRes.ok).toBe(false);

    // Refuses disabled inline-edit
    const refusedLocked = await act(() =>
      agent.act({ steps: [{ ref: locked.ref, action: "setValue", args: ["Blocked"] }] }),
    );
    expect(refusedLocked.ok).toBe(false);
  });

  test("keeps Save and Cancel reachable by keyboard and commits on a later blur", () => {
    const { container, getByTestId } = render(<ControlledInlineEdit />);
    const scoped = within(container);

    // An Enter commit must not swallow the blur of the next edit session.
    fireEvent.click(scoped.getByRole("button", { name: /Document title/ }));
    fireEvent.change(scoped.getByRole("textbox", { name: "Document title" }), {
      target: { value: "First" },
    });
    fireEvent.keyDown(scoped.getByRole("textbox", { name: "Document title" }), { key: "Enter" });
    expect(getByTestId("committed").textContent).toBe("First");

    fireEvent.click(scoped.getByRole("button", { name: /Document title/ }));
    const input = scoped.getByRole("textbox", { name: "Document title" });
    fireEvent.change(input, { target: { value: "Second" } });

    // Tab from the input to Save stays inside the editor.
    const save = scoped.getByRole("button", { name: "Save edit" });
    fireEvent.blur(input, { relatedTarget: save });
    expect(scoped.queryByRole("textbox", { name: "Document title" })).not.toBeNull();
    expect(getByTestId("committed").textContent).toBe("First");

    // Leaving the editor commits.
    fireEvent.blur(save, { relatedTarget: null });
    expect(scoped.queryByRole("textbox", { name: "Document title" })).toBeNull();
    expect(getByTestId("committed").textContent).toBe("Second");
  });

  test("types defaultValue as the string it keeps", () => {
    const { getByRole } = render(<InlineEdit defaultValue="Untitled" />);
    expect(getByRole("button").textContent).toContain("Untitled");

    // @ts-expect-error a number is not a value InlineEdit can hold
    const props: InlineEditProps = { defaultValue: 5 };
    expect(props).toBeDefined();
  });
});
