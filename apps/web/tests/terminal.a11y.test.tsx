import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { initPrefersReducedMotion, prefersReducedMotion } from "motion-dom";
import { Terminal, type TerminalStep } from "@/components/ui/terminal";

afterEach(cleanup);

const SESSION: TerminalStep[] = [
  { command: "bun install", output: ["Installed 42 packages"], exitCode: 0 },
  { command: "bun test", output: "1 fail\n", exitCode: 1 },
];

function withClipboard(writeText: (text: string) => Promise<void>) {
  const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  return () => {
    if (original) Object.defineProperty(navigator, "clipboard", original);
    else delete (navigator as { clipboard?: unknown }).clipboard;
  };
}

/** Runs a test as a visitor who asked for reduced motion. */
async function withReducedMotion(run: () => Promise<void>) {
  // Motion reads the setting once; read it now so the override below is kept.
  initPrefersReducedMotion();
  const before = prefersReducedMotion.current;
  prefersReducedMotion.current = true;
  try {
    await run();
  } finally {
    prefersReducedMotion.current = before;
  }
}

/** Lets React render outside act(), while the session plays and the bridge waits. */
async function live(run: () => Promise<void>) {
  const scope = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  scope.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    await run();
  } finally {
    scope.IS_REACT_ACT_ENVIRONMENT = true;
  }
}

describe("Terminal", () => {
  test("passes axe and gives screen readers the whole session at once", () =>
    withReducedMotion(async () => {
    const { container, getByRole } = render(<Terminal title="zsh · ~/atlas" session={SESSION} />);
    const terminal = getByRole("group", { name: "zsh · ~/atlas" });
    const transcript = terminal.querySelector("div.sr-only")?.textContent ?? "";
    expect(transcript).toContain("Command: bun install");
    expect(transcript).toContain("Installed 42 packages");
    expect(transcript).toContain("Exited with code 1");
    // The animated copy is hidden from screen readers so it is never read letter by letter.
    expect(terminal.querySelector(".font-mono.whitespace-pre-wrap")?.getAttribute("aria-hidden")).toBe("true");
    // Under reduced motion everything shows at once: no skip, a replay would do nothing.
    expect(terminal.getAttribute("data-status")).toBe("done");
    expect(terminal.querySelector('[aria-label="Show the whole session"]') === null).toBe(true);
    expect(terminal.querySelector('[aria-label="Replay session"]') === null).toBe(true);
    expect((await axe(container)).violations).toEqual([]);
    }));

  test("copy copies only the commands, and says so when the browser refuses", async () => {
    const copied: string[] = [];
    let restore = withClipboard(async (text) => {
      copied.push(text);
    });
    const { container } = render(<Terminal title="zsh" session={SESSION} />);
    // The page also has UI SDK's own announcer once anything has used it.
    const { getByRole } = within(container);
    try {
      await act(async () => fireEvent.click(getByRole("button", { name: "Copy commands" })));
      expect(copied).toEqual(["bun install\nbun test"]);
      expect(getByRole("button", { name: "Commands copied" })).toBeTruthy();
      expect(getByRole("status").textContent).toBe("Commands copied");
    } finally {
      restore();
    }

    restore = withClipboard(async () => {
      throw new Error("Denied");
    });
    try {
      await act(async () => fireEvent.click(getByRole("button", { name: "Commands copied" })));
      expect(getByRole("button", { name: "Copy failed" })).toBeTruthy();
      expect(getByRole("status").textContent).toBe("Copy failed");
    } finally {
      restore();
    }
  });

  test("an empty session renders no buttons and an agent is told there is nothing to play", async () => {
    const agent = createAgent();
    const { getByRole } = render(<Terminal title="Empty" session={[]} />);
    expect(getByRole("group", { name: "Empty" }).querySelectorAll("button").length).toBe(0);
    const replay = await act(() => agent.act({ steps: [{ ref: "Empty", action: "replay" }] }));
    expect(replay.ok).toBe(false);
  });

  test("an agent reads every command and its output, even while it is still typing", () =>
    live(async () => {
      const agent = createAgent();
      const { getByRole } = render(<Terminal title="zsh" session={SESSION} startOnView={false} />);
      await waitFor(() => expect(getByRole("group", { name: "zsh" }).getAttribute("data-status")).toBe("playing"));
      const entry = agent.snapshot().filter((item) => item.component === "terminal" && !item.offPage);
      expect(entry as unknown[]).toEqual([
        {
          ref: expect.any(String),
          component: "terminal",
          label: "zsh",
          status: "playing",
          steps: [
            { command: "bun install", output: "Installed 42 packages", exitCode: 0 },
            { command: "bun test", output: "1 fail", exitCode: 1 },
          ],
          actions: ["replay", "skip"],
        },
      ]);
    }));

  test("it waits to be in view, then types out; an agent and a person skip and replay it", () =>
    live(async () => {
      const agent = createAgent();
      const { getByRole } = render(<Terminal title="zsh" session={SESSION} typingSpeed={30} />);
      const terminal = getByRole("group", { name: "zsh" });
      // Not in view yet in a page without layout: nothing has been typed.
      expect(terminal.getAttribute("data-status")).toBe("idle");

      const replayed = await agent.act({ steps: [{ ref: "zsh", action: "replay" }] });
      expect(replayed.ok).toBe(true);
      await waitFor(() => expect(terminal.getAttribute("data-status")).toBe("playing"));
      expect(getByRole("button", { name: "Show the whole session" })).toBeTruthy();

      const skipped = await agent.act({ steps: [{ ref: "zsh", action: "skip" }] });
      expect(skipped.ok).toBe(true);
      await waitFor(() => expect(terminal.getAttribute("data-status")).toBe("done"));
      expect(getByRole("button", { name: "Replay session" })).toBeTruthy();

      // Already in full: a second skip says so and changes nothing.
      const again = await agent.act({ steps: [{ ref: "zsh", action: "skip" }] });
      expect(again.ok).toBe(true);
      expect(again.steps[0]?.result).toBe("The whole session is already shown.");

      fireEvent.click(getByRole("button", { name: "Replay session" }));
      await waitFor(() => expect(terminal.getAttribute("data-status")).toBe("playing"));
      fireEvent.click(getByRole("button", { name: "Show the whole session" }));
      await waitFor(() => expect(terminal.getAttribute("data-status")).toBe("done"));
    }));

  test("a session skipped before it was in view stays in full once it is", () =>
    live(async () => {
      const original = window.IntersectionObserver;
      let enter = () => {};
      class FakeObserver {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          enter = () => callback([{ isIntersecting: true }]);
        }
        observe() {}
        disconnect() {}
      }
      globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver;
      try {
        const agent = createAgent();
        const { getByRole } = render(<Terminal title="zsh" session={SESSION} />);
        const terminal = getByRole("group", { name: "zsh" });
        await waitFor(() => expect(terminal.getAttribute("data-status")).toBe("idle"));
        await agent.act({ steps: [{ ref: "zsh", action: "skip" }] });
        await waitFor(() => expect(terminal.getAttribute("data-status")).toBe("done"));
        enter();
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(terminal.getAttribute("data-status")).toBe("done");
      } finally {
        globalThis.IntersectionObserver = original;
      }
    }));

  test("under reduced motion it shows at once, and replay tells the agent why nothing moved", () =>
    withReducedMotion(async () => {
      const agent = createAgent();
      render(<Terminal title="zsh" session={SESSION} />);
      const replay = await act(() => agent.act({ steps: [{ ref: "zsh", action: "replay" }] }));
      expect(replay.ok).toBe(true);
      expect(replay.steps[0]?.result).toBe("Reduced motion is on, so the whole session is already shown.");
      expect(agent.snapshot().find((item) => item.component === "terminal" && !item.offPage)?.status).toBe("done");
    }));
});
