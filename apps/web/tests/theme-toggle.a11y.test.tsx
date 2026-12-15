import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { type ThemeChoice, ThemeToggle } from "@/components/micro/theme-toggle";

afterEach(cleanup);

/** Runs agent steps with React's own scheduling, so a controlled parent commits as it does in an app. */
async function operate(agent: ReturnType<typeof createAgent>, ref: string, args: unknown[]) {
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  env.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    return await agent.act({ steps: [{ ref, action: "setValue", args }] });
  } finally {
    env.IS_REACT_ACT_ENVIRONMENT = true;
  }
}

const thumbPhase = (container: HTMLElement) =>
  container.querySelector('[data-slot="segmented-control-indicator"] [data-phase]')?.getAttribute("data-phase");

describe("ThemeToggle", () => {
  test("passes axe, moves with the arrow keys, and reports without touching the page", async () => {
    const choices: ThemeChoice[] = [];
    localStorage.clear();
    const page = document.documentElement.outerHTML.slice(0, document.documentElement.outerHTML.indexOf(">"));
    const { container, getByRole } = render(
      <ThemeToggle defaultValue="light" onValueChange={(choice) => choices.push(choice)} />,
    );

    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("radiogroup", { name: "Theme" })).toBeTruthy();
    const light = getByRole("radio", { name: "Light" });
    const system = getByRole("radio", { name: "System" });
    const dark = getByRole("radio", { name: "Dark" });
    expect(light.getAttribute("aria-checked")).toBe("true");
    expect(thumbPhase(container)).toBe("light");

    act(() => light.focus());
    fireEvent.keyDown(light, { key: "ArrowRight" });
    expect(system.getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement === system).toBe(true);
    fireEvent.click(dark);
    expect(dark.getAttribute("aria-checked")).toBe("true");
    expect(thumbPhase(container)).toBe("dark");

    expect(choices).toEqual(["system", "dark"]);
    expect(localStorage.length).toBe(0);
    expect(document.documentElement.outerHTML.startsWith(page)).toBe(true);
  });

  test("a controlled toggle shows the value the app passes", () => {
    const { container, getByRole, rerender } = render(<ThemeToggle value="dark" />);
    fireEvent.click(getByRole("radio", { name: "Light" }));
    expect(getByRole("radio", { name: "Dark" }).getAttribute("aria-checked")).toBe("true");
    rerender(<ThemeToggle value="light" />);
    expect(getByRole("radio", { name: "Light" }).getAttribute("aria-checked")).toBe("true");
    expect(thumbPhase(container)).toBe("light");
  });

  test("an agent reads the choice, sets it, and is refused when it cannot", async () => {
    const agent = createAgent();
    function App() {
      const [choice, setChoice] = useState<ThemeChoice>("system");
      return (
        <>
          <ThemeToggle value={choice} onValueChange={setChoice} />
          <ThemeToggle aria-label="Locked theme" defaultValue="light" disabled />
        </>
      );
    }
    const { container, getAllByRole } = render(<App />);
    const read = (label: string) => agent.snapshot().find((item) => item.label === label && !item.offPage);
    const items = [
      { value: "light", label: "Light" },
      { value: "system", label: "System" },
      { value: "dark", label: "Dark" },
    ];

    expect(read("Theme") as unknown).toEqual({
      ref: expect.any(String),
      component: "segmented-control",
      label: "Theme",
      value: "system",
      items,
      actions: ["setValue"],
    });

    const set = await operate(agent, read("Theme")?.ref ?? "", ["Dark"]);
    expect(set.ok).toBe(true);
    expect(getAllByRole("radio", { name: "Dark" })[0]?.getAttribute("aria-checked")).toBe("true");
    expect(thumbPhase(container)).toBe("dark");
    expect(read("Theme")).toMatchObject({ value: "dark" });

    const unknown = await operate(agent, read("Theme")?.ref ?? "", ["sepia"]);
    expect(unknown.ok).toBe(false);
    const locked = await operate(agent, read("Locked theme")?.ref ?? "", ["dark"]);
    expect(locked.ok).toBe(false);
    expect(getAllByRole("radio", { name: "Light" })[1]?.getAttribute("aria-checked")).toBe("true");
  });
});
