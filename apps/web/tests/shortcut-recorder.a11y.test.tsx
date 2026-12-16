import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ShortcutRecorder } from "@/components/micro/shortcut-recorder";

afterEach(cleanup);

describe("ShortcutRecorder", () => {
  test("records a chord by keyboard, refuses conflicts, and lets Escape and Tab leave", async () => {
    const values: string[][] = [];
    const { container, getByRole } = render(
      <ShortcutRecorder label="Command palette" conflicts={["Meta+K"]} onValueChange={(v) => values.push(v)} />,
    );

    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("group", { name: "Command palette" })).toBeDefined();
    const recorder = getByRole("button", { name: /No shortcut/ });
    recorder.focus();

    // Enter starts recording; the hint says how to leave.
    fireEvent.click(recorder, { detail: 0 });
    expect(recorder.hasAttribute("data-recording")).toBe(true);
    expect(container.textContent).toContain("Esc to cancel, Tab to leave");
    expect((await axe(container)).violations).toEqual([]);

    // A bare letter needs a modifier and keeps recording.
    fireEvent.keyDown(recorder, { key: "k", code: "KeyK" });
    expect(container.textContent).toContain("Add Ctrl, Alt, or Cmd to the key");
    expect(recorder.hasAttribute("data-recording")).toBe(true);

    // Keys pressed while recording stay in the field: a page-level shortcut
    // listener must not run for a chord that is being captured.
    const heard: string[] = [];
    const onPageKey = (event: KeyboardEvent) => heard.push(event.key);
    document.addEventListener("keydown", onPageKey);
    fireEvent.keyDown(recorder, { key: "j", code: "KeyJ" });
    expect(heard).toEqual([]);

    // A taken chord shows the conflict state and is not saved.
    fireEvent.keyDown(recorder, { key: "k", code: "KeyK", metaKey: true });
    expect(container.textContent).toContain("Cmd + K is already in use");
    expect(values).toEqual([]);
    // The error border stands alone: the recording border would hide it.
    expect(recorder.className).toContain("border-destructive/70");
    expect(recorder.className).not.toContain("data-[recording]:border-foreground/60");

    // A free chord is saved and announced.
    fireEvent.keyDown(recorder, { key: "Control", code: "ControlLeft", ctrlKey: true });
    fireEvent.keyDown(recorder, { key: "K", code: "KeyK", ctrlKey: true, shiftKey: true });
    expect(values).toEqual([["Control", "Shift", "K"]]);
    expect(recorder.hasAttribute("data-recording")).toBe(false);
    expect(recorder.className).not.toContain("border-destructive");
    expect(recorder.getAttribute("aria-label")).toBe("Shortcut Ctrl + Shift + K. Press to record a new one.");
    expect(container.querySelector("[data-shortcut-status]")?.textContent).toBe("Shortcut set to Ctrl + Shift + K");

    // Escape cancels a new recording without changing the value.
    fireEvent.click(recorder, { detail: 1 });
    expect(recorder.hasAttribute("data-recording")).toBe(true);
    const escapeAllowed = fireEvent.keyDown(recorder, { key: "Escape", code: "Escape" });
    expect(escapeAllowed).toBe(false);
    expect(recorder.hasAttribute("data-recording")).toBe(false);

    // Tab is never captured: its default (moving focus) still happens.
    fireEvent.click(recorder, { detail: 1 });
    const tab = fireEvent.keyDown(recorder, { key: "Tab", code: "Tab", shiftKey: true });
    expect(tab).toBe(true);
    expect(recorder.hasAttribute("data-recording")).toBe(false);
    expect(values).toEqual([["Control", "Shift", "K"]]);

    // Tab reaches the page, and so does every key once recording has ended.
    fireEvent.keyDown(recorder, { key: "j", code: "KeyJ" });
    expect(heard).toEqual(["Tab", "j"]);
    document.removeEventListener("keydown", onPageKey);
  });

  test("clear keeps focus in the field, and agent actions share the chord rules", async () => {
    const agent = createAgent();
    const { getByRole } = render(
      <div>
        <ShortcutRecorder label="Search" defaultValue={["Control", "K"]} conflicts={["Control+P"]} />
        <ShortcutRecorder label="Locked" defaultValue={["Alt", "L"]} disabled />
      </div>,
    );

    const clear = getByRole("group", { name: "Search" }).querySelector("button[aria-label='Clear shortcut']") as HTMLElement;
    clear.focus();
    fireEvent.click(clear);
    const recorder = getByRole("button", { name: /No shortcut/ });
    expect(document.activeElement).toBe(recorder);
    expect(clear.getAttribute("aria-disabled")).toBe("true");

    const emptyClear = await act(() => agent.act({ steps: [{ ref: "Search", action: "clear" }] }));
    expect(emptyClear.ok).toBe(false);

    const bare = await act(() => agent.act({ steps: [{ ref: "Search", action: "setValue", args: ["k"] }] }));
    expect(bare.ok).toBe(false);
    const taken = await act(() => agent.act({ steps: [{ ref: "Search", action: "setValue", args: ["ctrl+p"] }] }));
    expect(taken.ok).toBe(false);

    const set = await act(() => agent.act({ steps: [{ ref: "Search", action: "setValue", args: ["cmd+shift+f"] }] }));
    expect(set.ok).toBe(true);
    expect(recorder.getAttribute("aria-label")).toBe("Shortcut Shift + Cmd + F. Press to record a new one.");

    const cleared = await act(() => agent.act({ steps: [{ ref: "Search", action: "clear" }] }));
    expect(cleared.ok).toBe(true);
    expect(getByRole("group", { name: "Search" }).querySelector("kbd")).toBe(null);

    const refused = await act(() => agent.act({ steps: [{ ref: "Locked", action: "clear" }] }));
    expect(refused.ok).toBe(false);
    const lockedRecorder = getByRole("button", { name: /Shortcut Alt \+ L/ });
    expect(lockedRecorder.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(lockedRecorder);
    expect(lockedRecorder.hasAttribute("data-recording")).toBe(false);
  });

  test("announces a controlled chord only once the app takes it", async () => {
    const agent = createAgent();
    const asked: string[][] = [];
    const field = (value: string[]) => (
      <ShortcutRecorder label="Search" value={value} onValueChange={(next) => asked.push(next)} />
    );
    const { container, rerender } = render(field(["Meta", "J"]));
    const status = () => container.querySelector("[data-shortcut-status]")?.textContent;
    const ask = (chord: string) =>
      act(() => agent.act({ steps: [{ ref: "Search", action: "setValue", args: [chord] }] }));

    // The app keeps its value: nothing was set, so nothing is announced.
    await ask("Ctrl+K");
    rerender(field(["Meta", "J"]));
    expect(asked).toEqual([["Control", "K"]]);
    expect(status()).toBe("");

    // The app takes it, here in a later render.
    await ask("Ctrl+K");
    rerender(field(["Control", "K"]));
    expect(status()).toBe("Shortcut set to Ctrl + K");

    // A change nobody asked for in the field stays silent.
    rerender(field(["Alt", "L"]));
    expect(status()).toBe("Shortcut set to Ctrl + K");
  });

  test("a canceled change is not announced", async () => {
    const { container, getByRole } = render(
      <ShortcutRecorder defaultValue={["Meta", "J"]} onValueChange={(_next, details) => details.cancel()} />,
    );
    fireEvent.click(getByRole("button", { name: "Clear shortcut" }));
    expect(container.querySelectorAll("kbd").length).toBe(2);
    expect(container.querySelector("[data-shortcut-status]")?.textContent).toBe("");
  });
});
