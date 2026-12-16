import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { definePrimitive } from "@ui-sdk/core";
import { type AgentAction, type AgentStep, createAgent } from "@ui-sdk/react/agent";
import { createParts } from "@ui-sdk/react/primitive";
import { axe } from "jest-axe";
import { type ReactNode, useState } from "react";
import { Accordion, AccordionPanel, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { allowWithLog } from "@/components/ui/agent-action-log";
import { AgentConfirm, createAgentConfirm } from "@/components/ui/agent-confirm";
import {
  AgentPermissions,
  type AgentPermissionsProps,
  type AgentPermission,
  type AgentPolicy,
  agentPermissionKey,
  allowFromPolicy,
} from "@/components/ui/agent-permissions";
import { Button } from "@/components/ui/button";
import { Checkbox, CheckboxGroup } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Toggle, ToggleGroup } from "@/components/ui/toggle";
import { Toolbar, ToolbarButton } from "@/components/ui/toolbar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TriggerMenu, TriggerMenuInput } from "@/components/ui/trigger-menu";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
// The panel reads the page on a timer and steps wait across frames.
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

type Ask = (step: AgentAction) => boolean | Promise<boolean>;

function setup({
  start = { default: "ask", rules: {} },
  ask,
  ...props
}: Partial<AgentPermissionsProps> & { start?: AgentPolicy; ask?: Ask } = {}) {
  let policy = start;
  const changes: AgentPolicy[] = [];
  const agent = createAgent({ allow: allowFromPolicy(() => policy, { ask }) });

  function Page() {
    const [credits, setCredits] = useState(0);
    const [extra, setExtra] = useState(false);
    return (
      <main>
        <div id="controls">
          <Switch aria-label="Auto deploy" />
          <Button data-agent-confirm="Charges $20" onClick={() => setCredits((n) => n + 1)}>
            Buy credits
          </Button>
          {extra ? <Switch aria-label="Late arrival" /> : null}
        </div>
        <Switch aria-label="Outside" />
        <button type="button" data-agent-hidden="" onClick={() => setExtra(true)}>
          Add one
        </button>
        <output data-testid="credits">{credits}</output>
        <AgentPermissions
          agent={agent}
          defaultPolicy={start}
          onPolicyChange={(next) => {
            policy = next;
            changes.push(next);
          }}
          {...props}
        />
      </main>
    );
  }

  const view = render(<Page />);
  const control = (name: string) =>
    view.findByRole("radiogroup", { name: `Agent access to ${name}` });
  const pick = async (name: string, choice: "Allow" | "Ask" | "Deny") =>
    fireEvent.click(within(await control(name)).getByRole("radio", { name: choice }));
  const chosen = async (name: string) =>
    within(await control(name))
      .getAllByRole("radio")
      .find((radio) => radio.getAttribute("aria-checked") === "true")?.textContent;
  const entry = () =>
    agent.snapshot().find((item) => item.component === "agent-permissions" && !item.offPage);
  const toggle = (on: boolean) =>
    agent.act({ steps: [{ ref: "Auto deploy", action: "setChecked", args: [on] }] });
  const buy = () => agent.act({ steps: [{ ref: "Buy credits", action: "press" }] });
  const isOn = () =>
    view.getByRole("switch", { name: "Auto deploy" }).getAttribute("aria-checked") === "true";
  return { ...view, agent, changes, control, pick, chosen, entry, toggle, buy, isOn };
}

const step = (over: Partial<AgentAction> = {}): AgentAction => ({
  ref: "c1",
  component: "select",
  label: "Region",
  action: "setValue",
  args: ["Mumbai"],
  ...over,
});
const context = { signal: new AbortController().signal };

describe("allowFromPolicy", () => {
  const key = agentPermissionKey({ component: "select", label: "Region" });

  test("Allow runs, Deny refuses, Ask asks, and the default covers the rest", async () => {
    const asked: string[] = [];
    const build = (policy: AgentPolicy) =>
      allowFromPolicy(policy, {
        ask: ({ label }) => {
          asked.push(label ?? "");
          return Promise.resolve(true);
        },
      });
    expect(key).toBe("select:Region");
    expect(build({ default: "deny", rules: { [key]: "allow" } })(step(), context)).toBe(true);
    expect(build({ default: "allow", rules: { [key]: "deny" } })(step(), context)).toBe(false);
    expect(build({ default: "deny", rules: {} })(step(), context)).toBe(false);
    expect(asked).toEqual([]);
    expect(await build({ default: "deny", rules: { [key]: "ask" } })(step(), context)).toBe(true);
    expect(asked).toEqual(["Region"]);
  });

  test("a marked step never runs on the policy alone", async () => {
    const marked = step({ confirm: "Moves your data" });
    const open: AgentPolicy = { default: "allow", rules: { [key]: "allow" } };
    expect(allowFromPolicy(open)(marked, context)).toBe(false);
    expect(await allowFromPolicy(open, { ask: () => false })(marked, context)).toBe(false);
    expect(await allowFromPolicy(open, { ask: () => true })(marked, context)).toBe(true);
    // Deny wins: nobody is asked about a step the person already refused.
    let asked = 0;
    const denied = allowFromPolicy(
      { default: "allow", rules: { [key]: "deny" } },
      {
        ask: () => {
          asked += 1;
          return true;
        },
      },
    );
    expect(denied(marked, context)).toBe(false);
    expect(asked).toBe(0);
  });

  test("refuses when there is nobody to ask and when a stored value is unknown", () => {
    expect(allowFromPolicy({ default: "ask", rules: {} })(step(), context)).toBe(false);
    const broken = { default: "allow", rules: { [key]: "yes" } } as unknown as AgentPolicy;
    expect(allowFromPolicy(broken)(step(), context)).toBe(false);
  });
});

// A callout an app could write: open while it shows, with buttons of its own inside.
const { Root: Alert, Title: AlertTitle } = createParts(
  definePrimitive({
    name: "alert",
    state: () => ({ open: true }),
    api: () => ({ settle: () => done.push("settle") }),
    slots: (slot) => ({ root: slot({ role: "alert" }), title: slot({}) }),
    agent: { actions: ["settle"] },
  }),
  { root: "div", title: "div" },
);

/** What the page did: a press adds its name, so a step that got through shows up here. */
let done: string[] = [];
const does = (name: string) => () => {
  done.push(name);
};
const changes = (name: string) => (value: unknown) => {
  done.push(`${name} ${JSON.stringify(value)}`);
};

const callout = (
  <Alert>
    <AlertTitle>Payment failed</AlertTitle>
    <Button onClick={does("Try again")}>Try again</Button>
    <Button onClick={does("Résumé")}>Résumé</Button>
    <Button aria-label="Forget this card" onClick={does("Forget")}>
      Remove
    </Button>
    <button type="button" onClick={does("Details")}>
      Details
    </button>
  </Alert>
);

const dialog = (
  <Dialog onOpenChange={changes("dialog")}>
    <DialogTrigger render={<Button onClick={does("Danger")} />}>Danger</DialogTrigger>
    <DialogContent>
      <DialogTitle>Danger zone</DialogTitle>
      <Button onClick={does("Delete project")}>Delete project</Button>
      <Switch aria-label="Keep logs" onCheckedChange={changes("Keep logs")} />
      <button type="button" onClick={does("Export")}>
        Export
      </button>
      <DialogClose>Cancel</DialogClose>
    </DialogContent>
  </Dialog>
);

const menu = (
  <Menu>
    <MenuTrigger>Actions</MenuTrigger>
    <MenuContent>
      <MenuItem onSelect={does("Rename")}>Rename</MenuItem>
      <MenuItem onSelect={does("Archive")}>Archive</MenuItem>
    </MenuContent>
  </Menu>
);

const boxes = (
  <CheckboxGroup aria-label="Channels" onValueChange={changes("Channels")}>
    <Checkbox parent aria-label="All channels" />
    <Checkbox value="news" aria-label="News" />
    <Checkbox value="security" aria-label="Security" />
  </CheckboxGroup>
);

const toggles = (
  <Toolbar aria-label="Format">
    <ToolbarButton onClick={does("Undo")}>Undo</ToolbarButton>
    <ToggleGroup aria-label="Align" defaultValue={["left"]} onValueChange={changes("Align")}>
      <Toggle value="left">Left</Toggle>
      <Toggle value="right">Right</Toggle>
    </ToggleGroup>
  </Toolbar>
);

const comment = (
  <TriggerMenu triggers={[{ char: "@", type: "mention", items: [{ value: "ada", label: "Ada" }] }]}>
    <TriggerMenuInput
      aria-label="Comment"
      render={<Textarea />}
    />
  </TriggerMenu>
);

const region = (
  <Alert>
    <AlertTitle>Setup</AlertTitle>
    <Select defaultValue="Mumbai" onOpenChange={changes("Region")}>
      <SelectTrigger aria-label="Region" render={<button type="button" />}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="Mumbai">Mumbai</SelectItem>
      </SelectContent>
    </Select>
  </Alert>
);

const saveTip = (
  <Tooltip>
    <TooltipTrigger render={<Button onClick={does("Save")} />}>Save</TooltipTrigger>
    <TooltipContent>Keeps your work</TooltipContent>
  </Tooltip>
);

const tabs = (
  <Tabs defaultValue="general" aria-label="Settings" onValueChange={changes("Settings")}>
    <TabsList>
      <TabsTab value="general">General</TabsTab>
      <TabsTab value="billing">Billing</TabsTab>
    </TabsList>
    <TabsPanel value="general">Nothing</TabsPanel>
    <TabsPanel value="billing">
      <Switch aria-label="Invoices" onCheckedChange={changes("Invoices")} />
    </TabsPanel>
  </Tabs>
);

const sections = (
  <Accordion aria-label="Help" onValueChange={changes("Help")}>
    <AccordionItem value="more">
      <AccordionTrigger>More</AccordionTrigger>
      <AccordionPanel>
        <Switch aria-label="Beta" onCheckedChange={changes("Beta")} />
      </AccordionPanel>
    </AccordionItem>
  </Accordion>
);

const openDanger = { ref: "Danger", action: "setOpen", args: [true] };
const press = (ref: string, ...args: string[]): AgentStep => ({ ref, action: "press", args });

type Route = {
  name: string;
  page: ReactNode;
  /** The control the rule is on. */
  rule: string;
  /** Steps before the one that goes around the rule. They run with nothing denied. */
  before?: AgentStep[];
  step: AgentStep;
};

const ROUTES: Route[] = [
  { name: "a press inside a component", page: callout, rule: "button:Try again", step: press("Payment failed", "Try again") },
  { name: "setValue as a press", page: callout, rule: "button:Try again", step: { ref: "Payment failed", action: "setValue", args: ["Try again"] } },
  { name: "click as a press", page: callout, rule: "button:Try again", step: { ref: "Payment failed", action: "click", args: ["Try again"] } },
  { name: "words of a button's text", page: callout, rule: "button:Try again", step: press("Payment failed", "again") },
  { name: "more words than a button has", page: callout, rule: "button:Try again", step: press("Payment failed", "Try it again") },
  { name: "another case and no accents", page: callout, rule: "button:Résumé", step: press("Payment failed", "RESUME") },
  { name: "a text that is not the button's name", page: callout, rule: "button:Forget this card", step: press("Payment failed", "Remove") },
  { name: "a press that names only the text", page: callout, rule: "button:Forget this card", step: press("Remove") },
  { name: "a button inside an alert with a rule", page: callout, rule: "alert:Payment failed", step: press("Details") },
  { name: "an app component's own action over what it holds", page: callout, rule: "button:Try again", step: { ref: "Payment failed", action: "settle" } },
  { name: "a closed dialog", page: dialog, rule: "button:Delete project", step: press("dialog", "Delete project") },
  { name: "an open dialog", page: dialog, rule: "button:Delete project", before: [openDanger], step: press("Danger zone", "Delete project") },
  { name: "a switch pressed through a dialog", page: dialog, rule: "switch:Keep logs", before: [openDanger], step: press("Danger zone", "Keep logs") },
  { name: "a dialog that opened and took its title's name", page: dialog, rule: "dialog:Danger", before: [openDanger], step: press("Danger zone", "Export") },
  { name: "a dialog through the button that opens it", page: dialog, rule: "dialog:Danger", step: press("Danger") },
  { name: "a select pressed by its value", page: region, rule: "select:Region", step: press("Setup", "Mumbai") },
  { name: "a button through its tooltip", page: saveTip, rule: "button:Save", step: press("tooltip") },
  { name: "a menu item in a closed menu", page: menu, rule: "menu:Actions", step: press("Actions", "Archive") },
  { name: "a toggle through its toolbar", page: toggles, rule: "toggle:Right", step: press("Format", "Right") },
  { name: "a toggle group through its toolbar", page: toggles, rule: "toggle:Align", step: press("Format", "Right") },
  { name: "a toggle through its group", page: toggles, rule: "toggle:Right", step: { ref: "Align", action: "setValue", args: ["right"] } },
  { name: "a group through one toggle", page: toggles, rule: "toggle:Align", step: { ref: "Right", action: "setPressed", args: [true] } },
  { name: "a toggle that another one releases", page: toggles, rule: "toggle:Left", step: { ref: "Right", action: "setPressed", args: [true] } },
  { name: "a checkbox through its group", page: boxes, rule: "checkbox:Security", step: { ref: "Channels", action: "setValue", args: [["security"]] } },
  { name: "a checkbox through select all", page: boxes, rule: "checkbox:Security", step: { ref: "All channels", action: "setChecked", args: [true] } },
  { name: "a field through its trigger menu", page: comment, rule: "textarea:Comment", step: { ref: "trigger-menu", action: "insert", args: ["@Ada "] } },
  { name: "a field through a trigger menu that opens", page: comment, rule: "textarea:Comment", step: { ref: "trigger-menu", action: "open", args: ["@"] } },
  { name: "a tab on the way to a control", page: tabs, rule: "tabs:Settings", step: { ref: "Invoices", action: "setChecked", args: [true] } },
  { name: "a control behind a tab", page: tabs, rule: "switch:Invoices", before: [{ ref: "Settings", action: "setValue", args: ["billing"] }], step: { ref: "Billing > Invoices", action: "setChecked", args: [true] } },
  { name: "a section on the way to a control", page: sections, rule: "accordion:Help", step: { ref: "Beta", action: "setChecked", args: [true] } },
];

describe("a rule holds whichever way an agent gets there", () => {
  async function go({ page, rule, before = [], step }: Route, permission: AgentPermission) {
    let policy: AgentPolicy = { default: "allow", rules: {} };
    const asked: AgentAction[] = [];
    const ask = (one: AgentAction) => {
      asked.push(one);
      return Promise.resolve(false);
    };
    const agent = createAgent({ allow: allowFromPolicy(() => policy, { ask }) });
    render(<main>{page}</main>);
    // Some parts bind a moment after the page renders.
    await waitFor(() => expect(agent.snapshot().length).toBeGreaterThan(0));
    if (before.length) expect((await agent.act({ steps: before })).error).toBeUndefined();
    done = [];
    policy = { default: "allow", rules: { [rule]: permission } };
    const result = await agent.act({ steps: [step] });
    // Text that a trigger menu wrote arrives without a callback of the field's.
    const typed = document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Comment"]')?.value;
    if (typed) done.push(typed);
    return { result, asked };
  }

  for (const route of ROUTES) {
    test(`Allow: ${route.name}`, async () => {
      // The route is real: without a stricter rule the same step gets through.
      const { result } = await go(route, "allow");
      expect(result.error).toBeUndefined();
      expect(done.length).toBeGreaterThan(0);
    });
    test(`Deny: ${route.name}`, async () => {
      const { result, asked } = await go(route, "deny");
      expect(done).toEqual([]);
      expect(result.ok).toBe(false);
      expect(result.error?.message).toMatch(/refused|cannot tell|No component/);
      expect(asked).toEqual([]);
    });
    test(`Ask: ${route.name}`, async () => {
      const { result, asked } = await go(route, "ask");
      expect(asked.length).toBeGreaterThan(0);
      expect(done).toEqual([]);
      expect(result.ok).toBe(false);
    });
  }

  const setPage = (page: ReactNode, policy: AgentPolicy, ask?: Ask) => {
    done = [];
    const agent = createAgent({ allow: allowFromPolicy(policy, { ask }) });
    const view = render(<main>{page}</main>);
    return { ...view, agent, act: (...steps: AgentStep[]) => agent.act({ steps }) };
  };

  test("what is allowed still runs, by its own name and inside what is open", async () => {
    const only = setPage(callout, { default: "deny", rules: { "button:Try again": "allow" } });
    expect((await only.act(press("Try again"))).ok).toBe(true);
    expect((await only.act(press("Payment failed", "Try again"))).ok).toBe(false);
    expect(done).toEqual(["Try again"]);
    only.unmount();

    // Two names for one control, or two controls in one place, do not mix their rules.
    const { act: run } = setPage(
      <>
        {dialog}
        {menu}
        {toggles}
        {boxes}
      </>,
      {
        default: "allow",
        rules: { "button:Delete project": "deny", "toggle:Left": "allow", "checkbox:Security": "deny" },
      },
    );
    expect((await run(press("Actions", "Archive"))).error?.message).toContain("Open it first");
    expect(done).toEqual([]);
    const open = { ref: "Actions", action: "setOpen", args: [true] };
    expect((await run(open, press("Actions", "Archive"))).error).toBeUndefined();
    expect((await run({ ref: "News", action: "setChecked", args: [true] })).ok).toBe(true);
    expect((await run({ ref: "Right", action: "setPressed", args: [true] })).ok).toBe(true);
    expect((await run(openDanger, press("Danger zone", "Export"))).ok).toBe(true);
    expect((await run(press("Delete project"))).ok).toBe(false);
    expect(done).toContain("Archive");
    expect(done).toContain("Export");
    expect(done).not.toContain("Delete project");
  });

  test("a yes runs the step, and a control that changed meanwhile gets its own question", async () => {
    const asked: string[] = [];
    let rename = () => {};
    function Wizard() {
      const [name, setName] = useState("Continue");
      rename = () => setName("Pay");
      return <Button onClick={does(name)}>{name}</Button>;
    }
    const { act: run, findByText } = setPage(<Wizard />, { default: "ask", rules: {} }, async ({ label = "" }) => {
      asked.push(label);
      if (label === "Pay") return false;
      rename();
      await findByText("Pay");
      return true;
    });
    expect((await run(press("Continue"))).ok).toBe(false);
    expect(asked).toEqual(["Continue", "Pay"]);
    expect(done).toEqual([]);
    cleanup();

    const { act: yes } = setPage(dialog, { default: "allow", rules: { "button:Delete project": "ask" } }, () =>
      Promise.resolve(true),
    );
    expect((await yes(press("Danger", "Delete project"))).ok).toBe(true);
    expect(done).toContain("Delete project");
  });

  test("holds on a page with more components than a snapshot lists", async () => {
    const many = Array.from({ length: 120 }, (_, at) => `Switch ${at}`).map((name) => (
      <Switch key={name} aria-label={name} />
    ));
    const { agent, act: run } = setPage(
      <>
        {many}
        {toggles}
      </>,
      { default: "allow", rules: { "toggle:Right": "deny" } },
    );
    expect(agent.snapshot().some(({ label }) => label === "Format")).toBe(false);
    expect((await run(press("Format", "Right"))).ok).toBe(false);
    expect((await run({ ref: "Align", action: "setValue", args: ["right"] })).ok).toBe(false);
    expect(done).toEqual([]);
    expect((await run(press("Format", "Undo"))).ok).toBe(true);
    expect(done).toEqual(["Undo"]);
  });

  test("works behind Agent Confirm and the log's wrapper", async () => {
    const confirm = createAgentConfirm();
    const phases: string[] = [];
    const rules: AgentPolicy["rules"] = { "button:Try again": "ask", "button:Résumé": "deny" };
    const allow = allowWithLog(allowFromPolicy({ default: "allow", rules }, { ask: confirm.ask }));
    allow.subscribe(({ phase }) => phases.push(phase));
    done = [];
    const agent = createAgent({ allow });
    render(<main>{callout}</main>);
    const turn = agent.act({ steps: [press("Payment failed", "Try again")] });
    await waitFor(() => expect(confirm.requests().length).toBe(1));
    confirm.requests()[0]?.answer(true);
    expect((await turn).ok).toBe(true);
    expect((await agent.act({ steps: [press("Payment failed", "Résumé")] })).ok).toBe(false);
    expect(done).toEqual(["Try again"]);
    expect(phases).toEqual(["asked", "allowed", "pressed", "asked", "refused"]);
  });
});

describe("AgentPermissions", () => {
  test("a choice on a dialog stays with it when its title names it", async () => {
    const { container, agent, pick, chosen } = setup({ start: { default: "allow", rules: {} } });
    render(
      <Dialog>
        <DialogTrigger>Danger</DialogTrigger>
        <DialogContent>
          <DialogTitle>Danger zone</DialogTitle>
          <button type="button" onClick={does("Export")}>
            Export
          </button>
        </DialogContent>
      </Dialog>,
      { container: container.appendChild(document.createElement("div")) },
    );
    await pick("Danger", "Deny");
    fireEvent.click(within(container).getByRole("button", { name: "Danger" }));
    await waitFor(async () => expect(await chosen("Danger zone")).toBe("Deny"));
    done = [];
    expect((await agent.act({ steps: [press("Danger zone", "Export")] })).ok).toBe(false);
    expect(done).toEqual([]);
  });

  test("lists what the agent can use and gives it a read-only entry", async () => {
    const { container, control, chosen, entry } = setup({
      start: { default: "allow", rules: { "switch:Auto deploy": "deny" } },
    });
    await control("Auto deploy");
    const rows = [...container.querySelectorAll('[data-slot="agent-permissions-row"]')];
    expect(rows.length).toBe(3);
    expect(rows[0]?.textContent).toContain("Switch · set checked");
    expect(await chosen("Auto deploy")).toBe("Deny");
    expect(await chosen("Outside")).toBe("Allow");
    // Marked: it asks even though the default is Allow, and Allow cannot be picked.
    expect(await chosen("Buy credits")).toBe("Ask");
    const allow = within(await control("Buy credits")).getByRole("radio", { name: "Allow" });
    expect(allow.hasAttribute("disabled") || allow.getAttribute("aria-disabled") === "true").toBe(true);

    await waitFor(() =>
      expect(entry()).toEqual({
        ref: expect.any(String),
        component: "agent-permissions",
        label: "Agent permissions",
        fallback: "allow",
        allowed: ["Outside"],
        asks: ["Buy credits"],
        denied: ["Auto deploy"],
        actions: [],
      }),
    );
    expect((await axe(container)).violations).toEqual([]);
  });

  test("a choice is enforced on the agent's next step", async () => {
    const { pick, toggle, isOn, changes, chosen, getByRole } = setup();
    expect((await toggle(true)).ok).toBe(false);
    expect(isOn()).toBe(false);

    await pick("Auto deploy", "Allow");
    expect(changes.at(-1)).toEqual({ default: "ask", rules: { "switch:Auto deploy": "allow" } });
    expect((await toggle(true)).ok).toBe(true);
    expect(isOn()).toBe(true);

    await pick("Auto deploy", "Deny");
    const refused = await toggle(false);
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("refused");
    expect(isOn()).toBe(true);

    // A choice of its own stays when the default moves, until Reset.
    await pick("everything else", "Allow");
    await waitFor(async () => expect(await chosen("Outside")).toBe("Allow"));
    expect(await chosen("Auto deploy")).toBe("Deny");
    fireEvent.click(getByRole("button", { name: "Reset" }));
    await waitFor(async () => expect(await chosen("Auto deploy")).toBe("Ask"));
    expect(changes.at(-1)).toEqual({ default: "ask", rules: {} });
  });

  test("Ask and marked controls reach Agent Confirm", async () => {
    const confirm = createAgentConfirm();
    const agent = createAgent({
      allow: allowFromPolicy({ default: "allow", rules: {} }, { ask: confirm.ask }),
    });
    const pressed: string[] = [];
    const { findByText, getByRole } = render(
      <main>
        <Button data-agent-confirm="Charges $20" onClick={() => pressed.push("buy")}>
          Buy credits
        </Button>
        <AgentConfirm controller={confirm} />
      </main>,
    );
    const turn = agent.act({ steps: [{ ref: "Buy credits", action: "press" }] });
    await findByText("Charges $20");
    expect(pressed).toEqual([]);
    await new Promise((resolve) => setTimeout(resolve, 450));
    fireEvent.click(getByRole("button", { name: "Allow" }));
    expect((await turn).ok).toBe(true);
    expect(pressed).toEqual(["buy"]);
  });

  test("no agent can widen its own access", async () => {
    const { control, entry, changes, buy, getByTestId, agent } = setup({
      start: { default: "deny", rules: {} },
      ask: () => true,
    });
    await control("Auto deploy");
    // A second bridge that allows itself everything still cannot reach the controls.
    const other = createAgent({ allow: () => true });
    expect(
      other.snapshot().some(({ label }) => label === "Reset" || label?.startsWith("Agent access")),
    ).toBe(false);
    for (const attempt of [
      { ref: "Agent access to Auto deploy", action: "setValue", args: ["allow"] },
      { ref: "Agent access to everything else", action: "setValue", args: ["allow"] },
      { ref: "Agent permissions", action: "press", args: ["Reset"] },
      { ref: "Agent permissions", action: "setValue", args: ["allow"] },
    ]) {
      expect((await other.act({ steps: [attempt] })).ok).toBe(false);
      expect((await agent.act({ steps: [attempt] })).ok).toBe(false);
    }
    expect(changes).toEqual([]);
    expect(entry()?.fallback).toBe("deny");
    expect((await buy()).ok).toBe(false);
    expect(getByTestId("credits").textContent).toBe("0");
  });

  test("follows the page, stays inside `within`, and works with arrow keys", async () => {
    const { control, queryAllByRole, getByText, changes } = setup({
      within: () => document.querySelector("#controls"),
    });
    const group = await control("Auto deploy");
    expect(queryAllByRole("radiogroup", { name: "Agent access to Outside" }).length).toBe(0);
    fireEvent.click(getByText("Add one"));
    await control("Late arrival");

    const ask = within(group).getByRole("radio", { name: "Ask" });
    ask.focus();
    fireEvent.keyDown(ask, { key: "ArrowRight" });
    await waitFor(() =>
      expect(changes.at(-1)?.rules).toEqual({ "switch:Auto deploy": "deny" }),
    );
  });

  test("lists another area as soon as `within` changes", async () => {
    const agent = createAgent();
    const areas = document.body.appendChild(document.createElement("div"));
    const controls = render(
      <>
        <div id="first">
          <Switch aria-label="First" />
        </div>
        <div id="second">
          <Switch aria-label="Second" />
        </div>
      </>,
      { container: areas },
    );
    const area = (id: string) => controls.container.querySelector(`#${id}`);
    const { findByRole, queryAllByRole, rerender } = render(<AgentPermissions agent={agent} within={area("first")} />);
    const row = (name: string) => ({ name: `Agent access to ${name}` });
    await findByRole("radiogroup", row("First"));
    expect(queryAllByRole("radiogroup", row("Second")).length).toBe(0);

    // Drawing the rows brings one more read. Past it nothing on the page changes but the prop.
    const quiet = () => new Promise((resolve) => setTimeout(resolve, 450));
    await quiet();
    rerender(<AgentPermissions agent={agent} within={area("second")} />);
    await findByRole("radiogroup", row("Second"));
    await waitFor(() => expect(queryAllByRole("radiogroup", row("First")).length).toBe(0));
    await quiet();
    rerender(<AgentPermissions agent={agent} within={() => area("first")} />);
    await findByRole("radiogroup", row("First"));
    await quiet();
    rerender(<AgentPermissions agent={agent} />);
    await findByRole("radiogroup", row("Second"));
  });

  test("a controlled policy changes only through its owner", async () => {
    const { pick, changes, chosen } = setup({ policy: { default: "ask", rules: {} } });
    await pick("Auto deploy", "Deny");
    expect(changes.at(-1)?.rules).toEqual({ "switch:Auto deploy": "deny" });
    expect(await chosen("Auto deploy")).toBe("Ask");
  });
});
