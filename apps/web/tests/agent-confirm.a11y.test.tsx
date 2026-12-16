import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { type AgentAction, createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import {
  AgentConfirm,
  type AgentConfirmProps,
  createAgentConfirm,
} from "@/components/ui/agent-confirm";
import { Button } from "@/components/ui/button";
import { PasswordInput, PasswordInputControl } from "@/components/ui/password-input";
import { Switch } from "@/components/ui/switch";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
// A step waits for the person across many frames, outside any one act() call.
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

const SENTENCE = "Charges $20 to your card for 1,000 credits";

function Page({ controller, ...props }: AgentConfirmProps) {
  const [credits, setCredits] = useState(0);
  return (
    <main>
      <input aria-label="Note" />
      <Button data-agent-confirm={SENTENCE} onClick={() => setCredits((n) => n + 1000)}>
        Buy credits
      </Button>
      <Switch aria-label="Auto-recharge" />
      <PasswordInput>
        <PasswordInputControl aria-label="Card PIN" />
      </PasswordInput>
      <output data-testid="credits">{credits}</output>
      <AgentConfirm controller={controller} {...props} />
    </main>
  );
}

function setup({
  when,
  timeout,
  ...props
}: Partial<AgentConfirmProps> & {
  when?: (step: AgentAction) => boolean;
  timeout?: number;
} = {}) {
  const controller = createAgentConfirm({ when });
  const agent = createAgent({ allow: controller.allow, timeout });
  const view = render(<Page controller={controller} {...props} />);
  const banners = () => view.container.querySelectorAll<HTMLElement>('[data-slot="agent-confirm-banner"]');
  const banner = async () => {
    await waitFor(() => expect(banners().length).toBe(1));
    return banners()[0] as HTMLElement;
  };
  const entry = () =>
    agent.snapshot().find((item) => item.component === "agent-confirm" && !item.offPage);
  const buy = (signal?: AbortSignal) =>
    agent.act({ steps: [{ ref: "Buy credits", action: "press" }] }, { signal });
  return { ...view, controller, agent, banners, banner, entry, buy };
}

/** Past the moments in which a press is not taken as an answer. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 450));

describe("AgentConfirm", () => {
  test("holds a marked step, shows its sentence, and Allow lets it run", async () => {
    const { container, getByRole, getByTestId, banner, banners, entry, buy } = setup();
    expect(entry()).toEqual({
      ref: expect.any(String),
      component: "agent-confirm",
      label: "Agent requests",
      waiting: 0,
      question: null,
      actions: [],
    });

    const turn = buy();
    const asked = await banner();
    expect(asked.textContent).toContain(SENTENCE);
    expect(asked.textContent).toContain("The agent wants to press “Buy credits”");
    expect(getByTestId("credits").textContent).toBe("0");
    expect((await axe(container)).violations).toEqual([]);
    expect(entry()).toEqual({
      ref: expect.any(String),
      component: "agent-confirm",
      label: "Agent requests",
      waiting: 1,
      question: SENTENCE,
      actions: [],
    });

    await settled();
    fireEvent.click(getByRole("button", { name: "Allow" }));
    expect((await turn).ok).toBe(true);
    expect(getByTestId("credits").textContent).toBe("1000");
    await waitFor(() => expect(banners().length).toBe(0));
  });

  test("Deny and Escape refuse the step, and focus goes back to where it was", async () => {
    const { getByRole, getByTestId, banner, banners, buy } = setup({ focusOnAsk: true });
    const note = getByRole("textbox", { name: "Note" });
    note.focus();

    const denied = buy();
    const asked = await banner();
    await waitFor(() => expect(document.activeElement === asked).toBe(true));
    await settled();
    fireEvent.click(getByRole("button", { name: "Deny" }));
    const result = await denied;
    expect(result.ok).toBe(false);
    expect(result.error?.message).toContain("The person said no");
    await waitFor(() => expect(document.activeElement === note).toBe(true));
    await waitFor(() => expect(banners().length).toBe(0));

    const escaped = buy();
    const again = await banner();
    await settled();
    fireEvent.keyDown(again, { key: "Escape" });
    expect((await escaped).ok).toBe(false);
    expect(getByTestId("credits").textContent).toBe("0");
  });

  test("leaves focus alone by default and ignores a press in its first moments", async () => {
    const { getByRole, getByTestId, banner, banners, buy } = setup();
    const note = getByRole("textbox", { name: "Note" });
    note.focus();
    const turn = buy();
    await banner();
    expect(document.activeElement === note).toBe(true);

    fireEvent.click(getByRole("button", { name: "Allow" }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(banners().length).toBe(1);
    expect(getByTestId("credits").textContent).toBe("0");

    await settled();
    fireEvent.click(getByRole("button", { name: "Deny" }));
    expect((await turn).ok).toBe(false);
  });

  test("F6 moves focus to the question and back, from a text field too", async () => {
    const { getByRole, banner, buy } = setup();
    const note = getByRole("textbox", { name: "Note" });
    note.focus();
    const stop = new AbortController();
    const turn = buy(stop.signal);
    const asked = await banner();
    expect(asked.getAttribute("aria-keyshortcuts")).toBe("F6");
    fireEvent.keyDown(note, { key: "F6" });
    expect(document.activeElement === asked).toBe(true);
    fireEvent.keyDown(asked, { key: "F6" });
    expect(document.activeElement === note).toBe(true);
    stop.abort();
    await turn;
  });

  test("closes itself when the turn is stopped and when nobody answers", async () => {
    const { controller, banner, banners, buy } = setup({ timeout: 300 });
    const stop = new AbortController();
    const stopped = buy(stop.signal);
    await banner();
    stop.abort();
    expect((await stopped).error?.message).toContain("cancelled");
    await waitFor(() => expect(banners().length).toBe(0));

    const ignored = buy();
    await banner();
    expect((await ignored).ok).toBe(false);
    await waitFor(() => expect(banners().length).toBe(0));
    expect(controller.requests().length).toBe(0);
  });

  test("lets unmarked steps run unless `when` picks them, and describes those in words", async () => {
    const { getByRole, banner, agent } = setup({ when: (step) => step.action === "setChecked" });
    const turn = agent.act({
      steps: [{ ref: "Auto-recharge", action: "setChecked", args: [true] }],
    });
    expect((await banner()).textContent).toContain("The agent wants to turn on Auto-recharge");
    expect(getByRole("switch").getAttribute("aria-checked")).toBe("false");
    await settled();
    fireEvent.click(getByRole("button", { name: "Allow" }));
    expect((await turn).ok).toBe(true);
    expect(getByRole("switch").getAttribute("aria-checked")).toBe("true");

    cleanup();
    const open = setup();
    const ran = await open.agent.act({
      steps: [{ ref: "Auto-recharge", action: "setChecked", args: [true] }],
    });
    expect(ran.ok).toBe(true);
    expect(open.banners().length).toBe(0);
  });

  test("keeps a value typed into a private field off the page and out of the snapshot", async () => {
    const { getByRole, banner, agent, entry } = setup({ when: () => true });
    const turn = agent.act({
      steps: [{ ref: "Card PIN", action: "setValue", args: ["4471"] }],
    });
    const asked = await banner();
    expect(asked.textContent).toContain("The agent wants to set Card PIN to a private value");
    expect(asked.textContent).not.toContain("4471");
    expect(JSON.stringify(entry())).not.toContain("4471");
    await settled();
    fireEvent.click(getByRole("button", { name: "Deny" }));
    expect((await turn).ok).toBe(false);
  });

  test("no agent on the page can answer, the asking one or another", async () => {
    const { getByTestId, banner, banners, buy } = setup();
    const stop = new AbortController();
    const turn = buy(stop.signal);
    await banner();
    await settled();

    // The asking bridge queues behind its own question, so a second one tries.
    const other = createAgent({ allow: () => true });
    expect(other.snapshot().some((item) => item.label === "Allow" || item.label === "Deny")).toBe(false);
    for (const step of [
      { ref: "Allow", action: "press" },
      { ref: "Agent requests", action: "press", args: ["Allow"] },
      { ref: "Agent requests", action: "answer", args: [true] },
    ]) {
      expect((await other.act({ steps: [step] })).ok).toBe(false);
    }
    expect(banners().length).toBe(1);
    expect(getByTestId("credits").textContent).toBe("0");
    stop.abort();
    await turn;
  });

  test("asks one question at a time and answers each on its own", async () => {
    const { controller, getByRole, banner } = setup();
    const step = { component: "button", action: "press", args: [], ref: "c0" };
    const { signal } = new AbortController();
    const first = controller.ask({ ...step, label: "Send" }, { signal });
    const second = controller.ask({ ...step, label: "Delete" }, { signal });
    const asked = await banner();
    expect(asked.textContent).toContain("Send");
    await settled();
    const allow = getByRole("button", { name: "Allow" });
    fireEvent.click(allow);
    fireEvent.click(allow);
    expect(await first).toBe(true);
    await waitFor(() => expect(asked.textContent).toContain("Delete"));
    // The second half of a double click lands on the next question and is ignored.
    fireEvent.click(getByRole("button", { name: "Allow" }));
    expect(controller.requests().length).toBe(1);
    await settled();
    fireEvent.click(getByRole("button", { name: "Deny" }));
    expect(await second).toBe(false);
  });
});
