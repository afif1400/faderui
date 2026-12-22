import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ContextMeter } from "@/components/ui/context-meter";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
// Compacting waits on the app across frames, outside any one act() call.
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

const BREAKDOWN = { system: 6_000, files: 42_000, messages: 51_000, tools: 9_000 };

const meterEntry = (agent: ReturnType<typeof createAgent>) =>
  agent.snapshot().find((item) => item.component === "context-meter" && !item.offPage);

describe("ContextMeter", () => {
  test("passes axe, names the figure in words, and opens the breakdown from the keyboard", async () => {
    const { container, getByRole } = render(
      <ContextMeter used={120_000} limit={200_000} breakdown={BREAKDOWN} onCompact={() => {}} />,
    );
    expect((await axe(container)).violations).toEqual([]);
    const group = getByRole("group", { name: "Context" });
    const trigger = getByRole("button", { name: "Context: 60% used" });
    expect(group.getAttribute("data-tone")).toBe("ok");

    trigger.focus();
    fireEvent.keyDown(trigger, { key: "Enter" });
    fireEvent.click(trigger);
    await waitFor(() => expect(document.body.textContent).toContain("120000 of 200000 tokens"));
    for (const word of ["System", "Files", "Messages", "Tools", "Other", "Free"]) {
      expect(document.body.textContent).toContain(word);
    }
    expect(getByRole("button", { name: "Compact" })).toBeTruthy();
    // The breakdown opens in the top layer, outside the test container.
    const popup = document.querySelector<HTMLElement>('[data-slot="popover-content"]');
    expect(popup).toBeTruthy();
    expect((await axe(popup as HTMLElement)).violations).toEqual([]);
  });

  test("warning and full tones are said in words, not only shown in colour", () => {
    const { getByRole, rerender } = render(<ContextMeter used={170_000} limit={200_000} />);
    expect(getByRole("button", { name: "Context: 85% used, Nearly full" })).toBeTruthy();
    expect(getByRole("status").textContent).toBe("Context: Nearly full");
    rerender(<ContextMeter used={199_000} limit={200_000} />);
    expect(getByRole("button", { name: "Context: 100% used, Full" })).toBeTruthy();
    expect(getByRole("group", { name: "Context" }).getAttribute("data-tone")).toBe("full");
    // Edges: an empty window, a zero limit, and more used than the limit.
    rerender(<ContextMeter used={0} limit={0} />);
    expect(getByRole("button", { name: "Context: 0% used" })).toBeTruthy();
    rerender(<ContextMeter used={250_000} limit={200_000} />);
    expect(getByRole("button", { name: "Context: 100% used, Full" })).toBeTruthy();
  });

  test("an agent reads used, limit and the breakdown, and has nothing to do without onCompact", async () => {
    const agent = createAgent();
    const { rerender } = render(<ContextMeter used={120_000} limit={200_000} breakdown={BREAKDOWN} />);
    expect(meterEntry(agent) as unknown).toEqual({
      ref: expect.any(String),
      component: "context-meter",
      label: "Context",
      used: 120_000,
      limit: 200_000,
      percent: 60,
      tone: "ok",
      breakdown: [
        { part: "system", label: "System", tokens: 6_000 },
        { part: "files", label: "Files", tokens: 42_000 },
        { part: "messages", label: "Messages", tokens: 51_000 },
        { part: "tools", label: "Tools", tokens: 9_000 },
        { part: "other", label: "Other", tokens: 12_000 },
        { part: "free", label: "Free", tokens: 80_000 },
      ],
      compacting: false,
      disabled: false,
      actions: [],
    });
    const refused = await agent.act({ steps: [{ ref: "Context", action: "compact" }] });
    expect(refused.ok).toBe(false);

    rerender(<ContextMeter used={30_000} limit={200_000} breakdown={{ system: 6_000, messages: 24_000 }} />);
    expect(meterEntry(agent)).toMatchObject({ used: 30_000, percent: 15 });
  });

  test("an agent compacts through the app, and a refused compact says so everywhere", async () => {
    const agent = createAgent();
    let calls = 0;
    let fail = false;
    const onCompact = () => {
      calls += 1;
      return fail ? Promise.reject(new Error("busy")) : Promise.resolve();
    };
    const { getByRole, rerender } = render(<ContextMeter used={190_000} limit={200_000} onCompact={onCompact} />);
    expect(meterEntry(agent)?.actions).toEqual(["compact"]);

    const done = await agent.act({ steps: [{ ref: "Context", action: "compact" }] });
    expect(done.ok).toBe(true);
    expect(calls).toBe(1);
    await waitFor(() => expect(getByRole("status").textContent).toBe("Context compacted"));

    fail = true;
    const failed = await agent.act({ steps: [{ ref: "Context", action: "compact" }] });
    expect(failed.ok).toBe(false);
    expect(failed.error?.message).toContain("could not compact");
    await waitFor(() => expect(getByRole("status").textContent).toBe("Couldn't compact. Try again."));

    // Disabled blocks the agent with a clear reason, and the button too.
    rerender(<ContextMeter used={190_000} limit={200_000} onCompact={onCompact} disabled />);
    expect(meterEntry(agent)).toMatchObject({ disabled: true });
    const blocked = await agent.act({ steps: [{ ref: "Context", action: "compact" }] });
    expect(blocked.ok).toBe(false);
    expect(blocked.error?.message).toContain("takes no compact now");
    expect(calls).toBe(2);
  });
});
