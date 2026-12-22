import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ToolApproval, type ToolApprovalDecision } from "@/components/ui/tool-approval";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
// Answers wait out the settle time across many frames, outside any one act() call.
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

/** Past the moments in which a press is not taken as an answer. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 450));

const ARGS = { database: "orders-prod", estimatedRows: 1204 };

function setup(props: Partial<Parameters<typeof ToolApproval>[0]> = {}) {
  const answers: { decision: ToolApprovalDecision; reason?: string }[] = [];
  const view = render(
    <ToolApproval
      tool="run_sql"
      risk="high"
      description="Deletes rows from the production orders table."
      args={ARGS}
      onDecide={(decision, { reason }) => {
        answers.push({ decision, reason });
      }}
      {...props}
    />,
  );
  const card = () => view.getByRole("group", { name: "Run run_sql?" });
  return { ...view, answers, card };
}

describe("ToolApproval", () => {
  test("passes axe, says the risk in words, and Allow once folds it into one line", async () => {
    const { container, getByRole, answers, card } = setup();
    expect((await axe(container)).violations).toEqual([]);
    expect(card().textContent).toContain("High risk");
    expect(card().textContent).toContain("database");
    expect(card().textContent).toContain("1204");
    expect(card().getAttribute("data-status")).toBe("pending");

    await settled();
    fireEvent.click(getByRole("button", { name: "Allow once" }));
    await waitFor(() => expect(card().getAttribute("data-status")).toBe("allowed-once"));
    expect(answers).toEqual([{ decision: "allow-once", reason: undefined }]);
    expect(card().textContent).toContain("Allowed once");
    // The buttons leave with the question.
    await waitFor(() => expect(card().querySelectorAll("button").length).toBe(0));
    await waitFor(() => expect(container.querySelector("[aria-live]")?.textContent).toBe("run_sql allowed once"));
    expect((await axe(container)).violations).toEqual([]);
  });

  test("Deny asks for a reason by keyboard, and Escape goes back", async () => {
    const { getByRole, queryAllByRole, answers, card } = setup();
    const one = (name: string) => waitFor(() => {
      const found = queryAllByRole("button", { name });
      expect(found.length).toBe(1);
      return found[0] as HTMLElement;
    });
    await settled();
    fireEvent.click(getByRole("button", { name: "Deny" }));
    const field = await waitFor(() => getByRole("textbox", { name: "Reason for denying, optional" }));
    await waitFor(() => expect(document.activeElement === field).toBe(true));
    fireEvent.keyDown(field, { key: "Escape" });
    const deny = await one("Deny");
    // Focus comes back to Deny, where the person left from.
    await waitFor(() => expect(document.activeElement === deny).toBe(true));
    expect(answers).toEqual([]);

    fireEvent.click(deny);
    const again = await waitFor(() => getByRole("textbox", { name: "Reason for denying, optional" }));
    fireEvent.change(again, { target: { value: "Use staging first" } });
    fireEvent.submit(again.closest("form") as HTMLFormElement);
    await waitFor(() => expect(card().getAttribute("data-status")).toBe("denied"));
    expect(answers).toEqual([{ decision: "deny", reason: "Use staging first" }]);
    expect(card().textContent).toContain("Use staging first");
  });

  test("ignores a press in its first moments and says when the app did not take the answer", async () => {
    let accept = false;
    const { getByRole, card, getByText, queryByRole } = setup({ onDecide: () => accept, alwaysAllow: false, askReason: false });
    expect(() => getByRole("button", { name: "Always allow" })).toThrow();
    fireEvent.click(getByRole("button", { name: "Allow once" }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(card().getAttribute("data-status")).toBe("pending");

    await settled();
    fireEvent.click(getByRole("button", { name: "Allow once" }));
    await waitFor(() => expect(getByText("Your answer did not go through. Try again.")).toBeTruthy());
    expect(card().getAttribute("data-status")).toBe("pending");

    accept = true;
    fireEvent.click(getByRole("button", { name: "Deny" }));
    await waitFor(() => expect(card().getAttribute("data-status")).toBe("denied"));
    expect(queryByRole("alert") === null).toBe(true);
  });

  test("takes one answer: a second press while the first is on its way does nothing", async () => {
    const answers: ToolApprovalDecision[] = [];
    let land: (value: boolean) => void = () => {};
    const { getByRole, card } = setup({
      onDecide: (decision) => {
        answers.push(decision);
        return new Promise<boolean>((resolve) => {
          land = resolve;
        });
      },
    });
    await settled();
    const allow = getByRole("button", { name: "Allow once" });
    allow.focus();
    fireEvent.click(allow);
    await waitFor(() => expect(getByRole("button", { name: "Always allow" }).getAttribute("aria-disabled")).toBe("true"));
    fireEvent.click(getByRole("button", { name: "Always allow" }));
    fireEvent.click(getByRole("button", { name: "Deny" }));
    expect(answers).toEqual(["allow-once"]);
    expect(card().querySelector("input") === null).toBe(true);

    land(true);
    await waitFor(() => expect(card().getAttribute("data-status")).toBe("allowed-once"));
    // The button left with the question, so focus waits on the card.
    await waitFor(() => expect(document.activeElement === card()).toBe(true));
  });

  test("shows a long argument whole, line breaks included", () => {
    const command = `echo start\n${"echo fine; ".repeat(60)}\nrm -rf /srv/data`;
    const { card } = setup({ args: { command } });
    expect(card().querySelector("dd")?.textContent).toBe(command);
  });

  test("shows expired and already-answered requests without buttons", async () => {
    const expired = render(<ToolApproval tool="send_email" risk="medium" expired onDecide={() => true} />);
    const card = expired.getByRole("group", { name: "Run send_email?" });
    expect(card.getAttribute("data-status")).toBe("expired");
    expect(card.textContent).toContain("Expired");
    expect(card.textContent).toContain("Medium risk");
    expect(card.querySelectorAll("button").length).toBe(0);
    expect((await axe(expired.container)).violations).toEqual([]);
    cleanup();

    const answered = render(<ToolApproval tool="search_orders" risk="low" decision="deny" reason="Not now" onDecide={() => true} />);
    const done = answered.getByRole("group", { name: "Run search_orders?" });
    expect(done.getAttribute("data-status")).toBe("denied");
    expect(done.textContent).toContain("Not now");
    expect(done.querySelectorAll("button").length).toBe(0);

    // Controlled: the app's answer wins, and a later one shows.
    answered.rerender(<ToolApproval tool="search_orders" risk="low" decision="always-allow" onDecide={() => true} />);
    expect(done.getAttribute("data-status")).toBe("always-allowed");
  });

  test("an agent reads the request and its state, and no agent can answer it", async () => {
    const asking = createAgent();
    const { card, answers } = setup();
    const read = () => asking.snapshot().find((item) => item.component === "tool-approval" && !item.offPage);
    expect(read()).toEqual({
      ref: expect.any(String),
      component: "tool-approval",
      label: "Run run_sql?",
      tool: "run_sql",
      args: ARGS,
      risk: "high",
      status: "pending",
      reason: null,
      actions: [],
    });
    expect(asking.snapshot().some((item) => !item.offPage && /allow|deny/i.test(item.label ?? ""))).toBe(false);

    await settled();
    // Not the asking agent, and not one whose `allow` says yes to everything.
    const other = createAgent({ allow: () => true });
    for (const agent of [asking, other]) {
      for (const step of [
        { ref: "Allow once", action: "press" },
        { ref: "Always allow", action: "press" },
        { ref: "Run run_sql?", action: "press", args: ["Allow once"] },
        { ref: "Run run_sql?", action: "allow" },
        { ref: "Run run_sql?", action: "setValue", args: ["allow-once"] },
      ]) {
        expect((await agent.act({ steps: [step] })).ok).toBe(false);
      }
    }
    expect(card().getAttribute("data-status")).toBe("pending");
    expect(answers).toEqual([]);
  });
});
