import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { type AgentStep, createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { AgentCursor, type AgentCursorProps } from "@/components/ui/agent-cursor";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

afterEach(cleanup);

const REGIONS = [
  { value: "us", label: "North America" },
  { value: "eu", label: "Europe" },
];

const wait = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));

/** Waits for the cursor to say `text`: it settles first, then visits one control at a time. */
async function says(container: HTMLElement, text: string) {
  for (let i = 0; i < 100 && live(container).textContent !== text; i++) await wait(20);
  expect(live(container).textContent).toBe(text);
}

const overlay = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-slot="agent-cursor"]') as HTMLElement;
const live = (container: HTMLElement) => overlay(container).querySelector(".sr-only") as HTMLElement;
const ring = (container: HTMLElement) => container.querySelector<HTMLElement>("[data-agent-cursor-ring]");

function setup(props: Partial<AgentCursorProps> = {}) {
  const agent = createAgent();
  const view = render(
    <div>
      <AgentCursor agent={agent} hideAfter={400} {...props} />
      <Select items={REGIONS} defaultValue="us">
        <SelectLabel>Region</SelectLabel>
        <SelectTrigger />
        <SelectContent>
          {REGIONS.map((region) => (
            <SelectItem key={region.value} value={region.value}>
              {region.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Switch aria-label="Alerts" />
      <Input aria-label="Access key" type="password" />
    </div>,
  );
  const run = (...steps: AgentStep[]) => act(() => agent.act({ steps }));
  const entry = () => agent.snapshot().find((item) => item.component === "agent-cursor");
  return { ...view, agent, run, entry };
}

describe("AgentCursor", () => {
  test("has its own read-only snapshot entry that follows the agent and goes quiet again", async () => {
    const { container, run, entry } = setup();
    expect(entry()).toMatchObject({
      component: "agent-cursor",
      label: "Agent cursor",
      actions: [],
      active: false,
      target: null,
      activity: null,
    });

    const result = await run({ ref: "Region", action: "setValue", args: ["Europe"] });
    expect(result.ok).toBe(true);
    await says(container, "Set Region to Europe");
    expect(entry()).toMatchObject({ active: true, target: "Region", activity: "Set Region to Europe" });

    await wait(600);
    expect(live(container).textContent).toBe("");
    expect(entry()).toMatchObject({ active: false, target: null, activity: null });
  });

  test("points at the changed control, one at a time, and at the trigger of a labelled select", async () => {
    const { container, getByRole, run } = setup();
    // No layout engine here, so each control gets a box of its own to find.
    const box = (el: HTMLElement, width: number) => {
      el.getBoundingClientRect = () => new DOMRect(10, 10, width, 30);
    };
    box(getByRole("combobox", { name: "Region" }), 200);
    box(getByRole("switch", { name: "Alerts" }), 44);

    await run(
      { ref: "Region", action: "setValue", args: ["Europe"] },
      { ref: "Alerts", action: "setChecked", args: [true] },
    );
    expect(getByRole("switch", { name: "Alerts" }).getAttribute("aria-checked")).toBe("true");

    await says(container, "Set Region to Europe");
    expect(ring(container)?.style.width).toBe("210px");
    await says(container, "Turned on Alerts");
    const rings = [...container.querySelectorAll<HTMLElement>("[data-agent-cursor-ring]")];
    expect(rings.some((el) => el.style.width === "54px")).toBe(true);
  });

  test("ignores a person's changes and never shows a private value", async () => {
    const { container, getByRole, run } = setup();
    fireEvent.click(getByRole("switch", { name: "Alerts" }));
    await wait(120);
    expect(live(container).textContent).toBe("");
    expect(ring(container)).toBeNull();

    await run({ ref: "Access key", action: "setValue", args: ["hunter2"] });
    await says(container, "Filled in Access key");
    expect(overlay(container).textContent).not.toContain("hunter2");
  });

  test("passes axe, hides its visuals, and takes neither focus nor the pointer", async () => {
    const { container, getByRole, run } = setup();
    expect((await axe(container)).violations).toEqual([]);

    const alerts = getByRole("switch", { name: "Alerts" });
    alerts.focus();
    await run({ ref: "Region", action: "setValue", args: ["Europe"] });
    await says(container, "Set Region to Europe");

    const root = overlay(container);
    expect(root.getAttribute("aria-live")).toBe("polite");
    expect(container.querySelectorAll('[data-slot="agent-cursor"] [aria-live]')).toHaveLength(0);
    expect(ring(container)?.closest('[aria-hidden="true"]')).toBeTruthy();
    expect(root.classList.contains("pointer-events-none")).toBe(true);
    expect(root.querySelectorAll("a, button, input, [tabindex]")).toHaveLength(0);
    expect(document.activeElement).toBe(alerts);
    expect((await axe(container)).violations).toEqual([]);
  });

  test("describe rewrites or skips a change, and labels translate the rest", async () => {
    const { container, run } = setup({
      describe: (change) => (change.label === "Region" ? null : change.key === "value" ? "Added the key" : undefined),
      labels: { turnedOn: "{label} an" },
    });
    await run(
      { ref: "Region", action: "setValue", args: ["Europe"] },
      { ref: "Alerts", action: "setChecked", args: [true] },
      { ref: "Access key", action: "setValue", args: ["hunter2"] },
    );
    await says(container, "Alerts an");
    await says(container, "Added the key");
  });
});
