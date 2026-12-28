import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { definePrimitive } from "@ui-sdk/core";
import { type AgentAction, type AgentStep, createAgent, registerTools } from "@ui-sdk/react/agent";
import { createParts } from "@ui-sdk/react/primitive";
import { axe } from "jest-axe";
import { AgentCursor, type AgentCursorProps, allowWithCursor } from "@/components/ui/agent-cursor";
import { MarqueeStrip } from "@/components/micro/marquee-strip";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { Input } from "@/components/ui/input";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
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

  test("holds a slider by its only handle and moves with it, and rings the whole slider", async () => {
    const agent = createAgent();
    const { container } = render(
      <div>
        <AgentCursor agent={agent} />
        <Slider aria-label="Weight" defaultValue={60} />
        <Slider aria-label="Price" defaultValue={[20, 80]} />
      </div>,
    );
    const [weight, price] = container.querySelectorAll<HTMLElement>('[data-slot="slider"]');
    const handle = weight.querySelector('[data-slot="slider-thumb"]') as HTMLElement;
    let left = 120;
    weight.getBoundingClientRect = () => new DOMRect(10, 10, 200, 20);
    price.getBoundingClientRect = () => new DOMRect(10, 50, 200, 20);
    handle.getBoundingClientRect = () => new DOMRect(left, 10, 20, 20);
    const marker = () => container.querySelector<HTMLElement>("[data-agent-cursor-marker]")?.style.transform;
    const settles = async (transform: string) => {
      for (let i = 0; i < 100 && marker() !== transform; i++) await wait(20);
      expect(marker()).toBe(transform);
    };
    const set = (ref: string, value: unknown) => act(() => agent.act({ steps: [{ ref, action: "setValue", args: [value] }] }));

    await set("Weight", 30);
    await says(container, "Set Weight to 30");
    await settles("translateX(130px) translateY(22.4px)");
    left = 60;
    await settles("translateX(70px) translateY(22.4px)");
    expect(ring(container)?.style.width).toBe("210px");

    // Two handles: neither one is the slider, so it is pointed at as a whole.
    await set("Price", [30, 80]);
    await settles("translateX(134px) translateY(62.4px)");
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

describe("AgentCursor words for states that are not switches", () => {
  test("a fold is unfolded or folded, and a pause is turned off", async () => {
    const agent = createAgent();
    const code = Array.from({ length: 20 }, (_, index) => `line ${index + 1}`).join("\n");
    const { container } = render(
      <div>
        <AgentCursor agent={agent} hideAfter={400} />
        <CodeBlock files={[{ name: "a.ts", code }]} />
        <MarqueeStrip aria-label="Partners">
          <span>Atlas</span>
        </MarqueeStrip>
      </div>,
    );
    const run = (ref: string, action: string) => act(() => agent.act({ steps: [{ ref, action }] }));
    for (const [ref, action, words] of [
      ["a.ts", "expand", "Unfolded a.ts"],
      ["a.ts", "collapse", "Folded a.ts"],
      ["Partners", "pause", "Turned off Partners"],
      ["Partners", "play", "Turned on Partners"],
    ] as const) {
      expect((await run(ref, action)).ok).toBe(true);
      await says(container, words);
      await says(container, "");
    }
  });
});

type Allow = NonNullable<Parameters<typeof allowWithCursor>[0]>;

const bell = definePrimitive({
  name: "bell",
  options: {},
  state: () => ({}),
  api: () => ({ ringTwice: () => "Rang." }),
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: ["ringTwice"] },
});
const { Root: Bell } = createParts(bell, { root: "section" });

/** An `allow` that waits until the test answers, like a question on the page. */
function question() {
  const calls: { step: AgentAction; context: { signal: AbortSignal }; answer: (allowed: boolean) => void }[] = [];
  const allow: Allow = (step, context) =>
    new Promise<boolean>((resolve) => calls.push({ step, context, answer: resolve }));
  return { allow, calls };
}

function setupPress(rule?: Allow, options: { timeout?: number } = {}) {
  const pressed: string[] = [];
  const steps = allowWithCursor(rule);
  const agent = createAgent({ allow: steps, ...options });
  const view = render(
    <div>
      <AgentCursor agent={agent} steps={steps} hideAfter={400} />
      <Button data-agent-confirm="Charges $20 to your card" onClick={() => pressed.push("credits")}>
        Buy credits
      </Button>
      <Button onClick={() => pressed.push("sync")}>Sync now</Button>
      <Switch aria-label="Alerts" />
      <Menu>
        <MenuTrigger>Project</MenuTrigger>
        <MenuContent>
          <MenuItem>Mark archived</MenuItem>
          <MenuItem>Rename</MenuItem>
        </MenuContent>
      </Menu>
      <Button data-agent-secret="" onClick={() => pressed.push("copy")}>
        Copy 4242
      </Button>
      <section data-agent-hidden="">
        <Button onClick={() => pressed.push("hidden")}>Show recovery codes</Button>
      </section>
      <Button onClick={() => pressed.push("key")}>
        Rotate key <span data-agent-hidden="">sk-live-99</span>
      </Button>
    </div>,
  );
  // Everything the cursor ever said, not only what it says now.
  const said: string[] = [];
  const watcher = new MutationObserver(() => {
    const text = live(view.container).textContent ?? "";
    if (text && said.at(-1) !== text) said.push(text);
  });
  watcher.observe(overlay(view.container), { subtree: true, childList: true, characterData: true });
  const entry = () => agent.snapshot().find((item) => item.component === "agent-cursor");
  return { ...view, agent, steps, pressed, said, entry };
}

const press = (ref: string): { steps: AgentStep[] } => ({ steps: [{ ref, action: "press" }] });

describe("AgentCursor with allowWithCursor", () => {
  // These turns wait for an answer, outside any one act() call.
  beforeEach(() => {
    env.IS_REACT_ACT_ENVIRONMENT = false;
  });
  afterEach(() => {
    env.IS_REACT_ACT_ENVIRONMENT = true;
  });

  test("shows a press at its button, in order with value changes", async () => {
    const { container, agent, pressed, said, getByRole } = setupPress(() => true);
    getByRole("button", { name: "Sync now" }).getBoundingClientRect = () => new DOMRect(10, 10, 90, 30);
    await act(() =>
      agent.act({
        steps: [
          { ref: "Alerts", action: "setChecked", args: [true] },
          { ref: "Sync now", action: "press" },
        ],
      }),
    );
    expect(pressed).toEqual(["sync"]);
    await says(container, "Pressed Sync now");
    const rings = [...container.querySelectorAll<HTMLElement>("[data-agent-cursor-ring]")];
    expect(rings.some((el) => el.style.width === "100px")).toBe(true);
    expect(said).toEqual(["Turned on Alerts", "Pressed Sync now"]);
  });

  test("names the button pressed inside a menu, and a person's press is not the agent's", async () => {
    const { container, agent, said, getByRole } = setupPress(() => true);
    fireEvent.click(getByRole("button", { name: "Sync now" }));
    await wait(120);
    expect(live(container).textContent).toBe("");

    const result = await agent.act({ steps: [{ ref: "Project", action: "press", args: ["Mark as archived"] }] });
    expect(result.ok).toBe(true);
    await says(container, "Pressed “Mark archived” in Project");
    await says(container, "");
    expect(said).toEqual(["Pressed “Mark archived” in Project"]);
  });

  test("points at the control while the step waits, longer than hideAfter, and says it was pressed only afterwards", async () => {
    const { allow, calls } = question();
    const { container, agent, pressed, said, entry } = setupPress(allow);
    const turn = agent.act(press("Buy credits"));
    await says(container, "Press Buy credits");
    expect(ring(container)).not.toBeNull();
    await wait(600);
    expect(entry()).toMatchObject({ active: true, target: "Buy credits", activity: "Press Buy credits" });
    expect(pressed).toEqual([]);

    calls[0]?.answer(true);
    await says(container, "Pressed Buy credits");
    expect((await turn).ok).toBe(true);
    expect(pressed).toEqual(["credits"]);
    expect(said).toEqual(["Press Buy credits", "Pressed Buy credits"]);
    await says(container, "");
  });

  test("points at a marked value step while it waits, without quoting the value", async () => {
    const { allow, calls } = question();
    const steps = allowWithCursor(allow);
    const agent = createAgent({ allow: steps });
    const { container } = render(
      <div>
        <AgentCursor agent={agent} steps={steps} hideAfter={400} />
        <div data-agent-confirm="Shares the note">
          <Input aria-label="Note" />
        </div>
      </div>,
    );
    const turn = agent.act({ steps: [{ ref: "Note", action: "setValue", args: ["Atlas"] }] });
    await says(container, "Change Note");
    calls[0]?.answer(true);
    expect((await turn).ok).toBe(true);
    await says(container, "Set Note to Atlas");
  });

  test("a refused, cancelled or timed out press leaves without ever being shown as done", async () => {
    const { allow, calls } = question();
    const { container, agent, pressed, said } = setupPress(allow, { timeout: 400 });

    const refused = agent.act(press("Buy credits"));
    await says(container, "Press Buy credits");
    calls[0]?.answer(false);
    expect((await refused).ok).toBe(false);
    await says(container, "");

    const controller = new AbortController();
    const cancelled = agent.act(press("Buy credits"), { signal: controller.signal });
    await says(container, "Press Buy credits");
    controller.abort();
    expect((await cancelled).ok).toBe(false);
    await says(container, "");
    // A late answer to a question nobody waits for changes nothing.
    calls[1]?.answer(true);

    const late = agent.act(press("Buy credits"));
    await says(container, "Press Buy credits");
    expect((await late).error?.message).toContain("No answer");
    await says(container, "");

    expect(pressed).toEqual([]);
    expect(said.some((text) => text.startsWith("Pressed"))).toBe(false);
  });

  test("a press allowed here but refused by a later rule is not shown as done", async () => {
    const { container, agent, pressed, said, getByRole } = setupPress(() => true);
    // The browser's own agent: `registerTools` asks its rule after the bridge's.
    const tools = new Map<string, (input: unknown, context: object) => Promise<{ ok: boolean }>>();
    const page = document as { modelContext?: unknown };
    page.modelContext = {
      registerTool: async ({ name, execute }: { name: string; execute: (input: unknown, context: object) => Promise<{ ok: boolean }> }) => {
        tools.set(name, execute);
      },
    };
    const unregister = registerTools(agent, { allow: () => false });
    delete page.modelContext;

    const result = await tools.get("act")?.(press("Sync now"), {});
    expect(result?.ok).toBe(false);
    // The app's own code presses the button later. That is not the agent either.
    getByRole("button", { name: "Sync now" }).click();
    await wait(150);
    unregister();
    expect(pressed).toEqual(["sync"]);
    expect(live(container).textContent).toBe("");
    expect(said).toEqual([]);
  });

  test("names an action that changes no state, without claiming more", async () => {
    const steps = allowWithCursor();
    const agent = createAgent({ allow: steps });
    const { container } = render(
      <div>
        <AgentCursor agent={agent} steps={steps} hideAfter={400} />
        <Bell aria-label="Front door" />
      </div>,
    );
    expect((await agent.act({ steps: [{ ref: "Front door", action: "ringTwice" }] })).ok).toBe(true);
    await says(container, "Ring twice on Front door");
  });

  test("private and hidden text stays out of the cursor", async () => {
    const { container, agent, pressed, said } = setupPress(() => true);
    await act(() => agent.act(press("Copy 4242")));
    await says(container, "Pressed a private control");
    expect((await agent.act(press("Show recovery codes"))).ok).toBe(false);
    await act(() => agent.act(press("Rotate key")));
    await says(container, "Pressed Rotate key");
    expect(pressed).toEqual(["copy", "key"]);
    expect(said.join()).not.toMatch(/4242|recovery|sk-live/);
  });
});

describe("allowWithCursor", () => {
  const step: AgentAction = { ref: "c1", component: "button", label: "Save", action: "press", args: [] };

  test("hands the rule the same step and context, and returns its answer untouched", async () => {
    const context = { signal: new AbortController().signal };
    const given: unknown[][] = [];
    const yes = Promise.resolve(true);
    const answers: (boolean | Promise<boolean>)[] = [true, false, yes];
    for (const answer of answers) {
      const allow = allowWithCursor((...args) => {
        given.push(args);
        return answer;
      });
      // A listener that breaks, or answers, changes nothing.
      allow.subscribe(() => true);
      expect(allow(step, context)).toBe(answer);
    }
    for (const [gotStep, gotContext] of given) {
      expect(gotStep).toBe(step);
      expect(gotContext).toBe(context);
    }
    const failure = new Error("offline");
    expect(() =>
      allowWithCursor(() => {
        throw failure;
      })(step, context),
    ).toThrow(failure);
    await expect(allowWithCursor(() => Promise.reject(failure))(step, context)).rejects.toBe(failure);
  });

  test("without a rule, a marked step fails as it does on a bridge without allow", async () => {
    const { agent, pressed, container } = setupPress();
    const marked = await act(() => agent.act(press("Buy credits")));
    expect((await act(() => createAgent().act(press("Buy credits")))).error?.message).toBe(marked.error?.message as string);
    expect(marked.ok).toBe(false);
    expect(marked.error?.message).toContain('Needs a person: "Charges $20 to your card"');
    expect(pressed).toEqual([]);

    expect((await act(() => agent.act(press("Sync now")))).ok).toBe(true);
    expect(pressed).toEqual(["sync"]);
    await says(container, "Pressed Sync now");
  });
});
