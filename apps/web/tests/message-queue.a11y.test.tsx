import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import {
  MessageQueue,
  type MessageQueueChangeDetails,
  type MessageQueueProps,
  type QueuedMessage,
} from "@/components/ui/message-queue";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
// Rows leave over several frames, outside any one act() call.
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

const START: QueuedMessage[] = [
  { id: "a", text: "Keep it under 50 words." },
  { id: "b", text: "Lead with CSV export." },
  { id: "c", text: "Then a one-line version." },
];

type Options = Partial<MessageQueueProps> & {
  start?: QueuedMessage[];
  /** The app keeps its queue as it was, whatever the queue asks. */
  keep?: boolean;
  sendNow?: boolean | ((item: QueuedMessage) => unknown);
  pause?: boolean;
};

function setup({ start = START, keep = false, sendNow = true, pause = true, ...props }: Options = {}) {
  const changes: MessageQueueChangeDetails[] = [];
  const sent: string[] = [];
  let current = start;
  let setItems: (items: QueuedMessage[]) => void = () => {};

  function Harness() {
    const [items, set] = useState(start);
    const [paused, setPaused] = useState(false);
    current = items;
    setItems = set;
    return (
      <MessageQueue
        items={items}
        onItemsChange={(next, details) => {
          changes.push(details);
          if (!keep) set(next);
        }}
        onSendNow={
          sendNow === false
            ? undefined
            : (item) => {
                if (typeof sendNow === "function") return sendNow(item);
                sent.push(item.text);
                set((list) => list.filter((entry) => entry.id !== item.id));
              }
        }
        paused={paused}
        onPausedChange={pause ? (value) => !keep && setPaused(value) : undefined}
        {...props}
      />
    );
  }

  const view = render(<Harness />);
  const texts = () => Array.from(view.container.querySelectorAll("li:not([inert]) p")).map((p) => p.textContent);
  const live = () => view.container.querySelector("[aria-live='polite']")?.textContent ?? "";
  return { ...view, changes, sent, texts, live, items: () => current, setItems: (next: QueuedMessage[]) => setItems(next) };
}

const press = (el: Element, key: string) => fireEvent.keyDown(el, { key });

describe("MessageQueue", () => {
  test("passes axe, lists the queue in order with the next one marked, and folds a long queue", async () => {
    const many = [...START, { id: "d", text: "Add a tweet." }, { id: "e", text: "Thanks!" }];
    const { container, getByRole, queryByRole, texts } = setup({ start: many });
    expect((await axe(container)).violations).toEqual([]);
    const group = getByRole("group", { name: "Queued messages" });
    expect(group.textContent).toContain("queued");
    expect(texts()).toEqual(["NextKeep it under 50 words.", "Lead with CSV export.", "Then a one-line version."]);
    expect(getByRole("button", { name: "Reorder message 1" })).toBeTruthy();
    expect(getByRole("button", { name: "Send message 2 now" })).toBeTruthy();

    const more = getByRole("button", { name: "Show 2 more" });
    expect(more.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(more);
    await waitFor(() => expect(texts().length).toBe(5));
    fireEvent.click(getByRole("button", { name: "Show less" }));
    await waitFor(() => expect(texts().length).toBe(3));
    expect(queryByRole("button", { name: "Show less" }) === null).toBe(true);
    expect((await axe(container)).violations).toEqual([]);
  });

  test("moves a message with the keyboard, and Escape puts it back", async () => {
    const { getByRole, changes, texts, items } = setup();
    const handle = getByRole("button", { name: "Reorder message 1" });
    handle.focus();
    press(handle, " ");
    press(handle, "ArrowDown");
    press(handle, "Escape");
    expect(items().map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(changes).toEqual([]);

    press(handle, " ");
    press(handle, "ArrowDown");
    press(handle, "ArrowDown");
    press(handle, " ");
    await waitFor(() => expect(items().map((item) => item.id)).toEqual(["b", "c", "a"]));
    expect(changes).toEqual([{ reason: "move", id: "a", source: "person" }]);
    await waitFor(() => expect(texts()[2]).toBe("Keep it under 50 words."));
    // Focus stays with the message it moved.
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("Reorder message 3"));

    // Move up, for screen readers that turn Space into a click.
    fireEvent.click(getByRole("button", { name: "Move message 3 up" }));
    await waitFor(() => expect(items().map((item) => item.id)).toEqual(["b", "a", "c"]));
    expect(getByRole("button", { name: "Move message 1 up" }).getAttribute("aria-disabled")).toBe("true");
  });

  test("edits in place, Escape cancels, and a blank edit removes", async () => {
    // The app hears who is being edited, and that it ended only after the new text is in.
    const heard: string[] = [];
    const { getByRole, queryByRole, changes, items, live } = setup({
      onEditingChange: (id) => heard.push(`${id}: ${items()[1]?.text}`),
    });
    fireEvent.click(getByRole("button", { name: "Edit message 2" }));
    const field = await waitFor(() => getByRole("textbox", { name: "Queued message 2" }) as HTMLTextAreaElement);
    await waitFor(() => expect(document.activeElement === field).toBe(true));
    fireEvent.change(field, { target: { value: "Lead with saved filters." } });
    press(field, "Escape");
    await waitFor(() => expect(queryByRole("textbox") === null).toBe(true));
    expect(items()[1]?.text).toBe("Lead with CSV export.");
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("Edit message 2"));

    fireEvent.click(getByRole("button", { name: "Edit message 2" }));
    const again = await waitFor(() => getByRole("textbox", { name: "Queued message 2" }));
    fireEvent.change(again, { target: { value: "  Lead with saved filters.  " } });
    press(again, "Enter");
    await waitFor(() => expect(items()[1]?.text).toBe("Lead with saved filters."));
    expect(changes).toEqual([{ reason: "edit", id: "b", source: "person" }]);
    await waitFor(() => expect(live()).toBe("Saved"));
    expect(heard).toEqual([
      "b: Lead with CSV export.",
      "null: Lead with CSV export.",
      "b: Lead with CSV export.",
      "null: Lead with saved filters.",
    ]);

    fireEvent.click(getByRole("button", { name: "Edit message 3" }));
    const blank = await waitFor(() => getByRole("textbox", { name: "Queued message 3" }));
    fireEvent.change(blank, { target: { value: "   " } });
    expect(getByRole("button", { name: "Remove" })).toBeTruthy();
    press(blank, "Enter");
    await waitFor(() => expect(items().map((item) => item.id)).toEqual(["a", "b"]));
    await waitFor(() => expect(live()).toBe("Removed: Then a one-line version."));
  });

  test("removing keeps focus in the queue, and a message the app sends is announced as sent", async () => {
    const { getByRole, items, live, setItems, texts } = setup();
    fireEvent.click(getByRole("button", { name: "Remove message 1" }));
    await waitFor(() => expect(items().map((item) => item.id)).toEqual(["b", "c"]));
    await waitFor(() => expect(live()).toBe("Removed: Keep it under 50 words."));
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("Remove message 1"));

    setItems(items().slice(1));
    await waitFor(() => expect(live()).toBe("Sent: Lead with CSV export."));
    await waitFor(() => expect(texts()).toEqual(["NextThen a one-line version."]));
  });

  test("Send now: a refusal stays and says so, and a send leaves", async () => {
    let accept = false;
    const sent: string[] = [];
    const { getByRole, getByText, items, live } = setup({
      sendNow: async (item) => {
        if (!accept) return false;
        sent.push(item.id);
      },
    });
    fireEvent.click(getByRole("button", { name: "Send message 2 now" }));
    await waitFor(() => expect(getByText("Did not send \u201cLead with CSV export.\u201d. Try again.")).toBeTruthy());
    expect(getByRole("alert")).toBeTruthy();
    expect(items().length).toBe(3);

    accept = true;
    fireEvent.click(getByRole("button", { name: "Send message 2 now" }));
    await waitFor(() => expect(sent).toEqual(["b"]));
    // This app's onSendNow does not take it out; the queue does not claim it did.
    expect(items().length).toBe(3);
    expect(live().startsWith("Sent")).toBe(false);
  });

  test("pause and resume, and no control that has nothing to call", async () => {
    const { getByRole, live, container } = setup();
    const group = getByRole("group", { name: "Queued messages" });
    fireEvent.click(getByRole("button", { name: "Pause queue" }));
    await waitFor(() => expect(group.hasAttribute("data-paused")).toBe(true));
    expect(live()).toBe("Queue paused");
    expect(group.textContent).toContain("Paused");
    fireEvent.click(getByRole("button", { name: "Resume queue" }));
    await waitFor(() => expect(group.hasAttribute("data-paused")).toBe(false));
    expect(live()).toBe("Queue resumed");
    cleanup();

    const bare = render(<MessageQueue items={START} />);
    expect(bare.container.querySelectorAll("button").length).toBe(0);
    expect((await axe(bare.container)).violations).toEqual([]);
    cleanup();

    const empty = render(<MessageQueue items={[]} onItemsChange={() => {}} />);
    expect(empty.container.querySelector("ul") === null).toBe(true);
    expect(createAgent().snapshot().some((item) => item.component === "message-queue" && !item.offPage)).toBe(false);
    void container;
  });

  test("an app that keeps its queue: nothing changes and the queue says so", async () => {
    const { getByRole, getByText, items, changes } = setup({ keep: true });
    fireEvent.click(getByRole("button", { name: "Remove message 1" }));
    await waitFor(() => expect(getByText("That change did not go through.")).toBeTruthy());
    expect(items().length).toBe(3);
    expect(changes).toEqual([{ reason: "remove", id: "a", source: "person" }]);
    expect(getByRole("button", { name: "Remove message 1" })).toBeTruthy();
  });

  test("disabled blocks people and agents", async () => {
    const { getByRole, items } = setup({ disabled: true, allowAgent: true });
    expect(getByRole("button", { name: "Remove message 1" }).hasAttribute("disabled")).toBe(true);
    expect(getByRole("button", { name: "Reorder message 1" }).hasAttribute("disabled")).toBe(true);
    const result = await createAgent().act({ steps: [{ ref: "Queued messages", action: "remove", args: ["a"] }] });
    expect(result.ok).toBe(false);
    expect(items().length).toBe(3);
  });

  test("by default an agent reads the queue in order and can change nothing", async () => {
    const agent = createAgent();
    const { items, changes, sent } = setup();
    const entry = agent.snapshot().find((item) => item.component === "message-queue" && !item.offPage);
    expect(entry).toEqual({
      ref: expect.any(String),
      component: "message-queue",
      label: "Queued messages",
      messages: START,
      paused: false,
      disabled: false,
      actions: [],
    });
    for (const step of [
      { ref: "Queued messages", action: "edit", args: ["a", "Hi"] },
      { ref: "Queued messages", action: "remove", args: ["a"] },
      { ref: "Queued messages", action: "move", args: ["a", 3] },
      { ref: "Queued messages", action: "sendNow", args: ["a"] },
      { ref: "Queued messages", action: "setPaused", args: [true] },
      { ref: "Queued messages", action: "press", args: ["Remove message 1"] },
      { ref: "Queued messages", action: "press", args: ["Send message 1 now"] },
      { ref: "Remove message 1", action: "press" },
    ]) {
      expect((await agent.act({ steps: [step] })).ok).toBe(false);
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(items()).toEqual(START);
    expect(changes).toEqual([]);
    expect(sent).toEqual([]);
  });

  test("with allowAgent, an agent edits, moves, removes, sends and pauses through the app", async () => {
    const agent = createAgent();
    const { container, items, changes, sent, texts } = setup({ allowAgent: true });
    const read = () => agent.snapshot().find((item) => item.component === "message-queue" && !item.offPage);
    expect(read()?.actions).toEqual(["edit", "remove", "move", "sendNow", "setPaused"]);

    const act = (action: string, args: unknown[]) => agent.act({ steps: [{ ref: "Queued messages", action, args }] });
    expect((await act("edit", ["b", "Lead with saved filters."])).ok).toBe(true);
    await waitFor(() => expect(texts()[1]).toBe("Lead with saved filters."));
    expect((await act("move", ["a", 3])).ok).toBe(true);
    await waitFor(() => expect(items().map((item) => item.id)).toEqual(["b", "c", "a"]));
    expect((await act("remove", ["c"])).ok).toBe(true);
    await waitFor(() => expect(items().map((item) => item.id)).toEqual(["b", "a"]));
    await act("sendNow", ["b"]);
    await waitFor(() => expect(sent).toEqual(["Lead with saved filters."]));
    expect((await act("setPaused", [true])).ok).toBe(true);
    await waitFor(() => expect(read()?.paused).toBe(true));
    expect(changes.map((change) => `${change.reason}:${change.id}:${change.source}`)).toEqual([
      "edit:b:agent",
      "move:a:agent",
      "remove:c:agent",
    ]);

    // Bad input is refused with a reason, and changes nothing.
    for (const [action, args, message] of [
      ["move", ["a", 9], "Positions run from 1 to 1"],
      ["edit", ["a", "  "], "needs text"],
      ["remove", ["zz"], 'No queued message "zz"'],
    ] as const) {
      const result = await act(action, [...args]);
      expect(result.ok).toBe(false);
      expect(result.error?.message ?? "").toContain(message);
    }
    expect(items().map((item) => item.id)).toEqual(["a"]);
    expect(container.querySelector("[role='alert']") === null).toBe(true);
  });

  test("with allowAgent, a change the app keeps fails the agent's step and shows on screen", async () => {
    const agent = createAgent();
    const { getByText, items } = setup({ allowAgent: true, keep: true });
    const result = await agent.act({ steps: [{ ref: "Queued messages", action: "remove", args: ["a"] }] });
    expect(result.error?.message ?? "").toBe("The app kept the queue as it was.");
    expect(items().length).toBe(3);
    await waitFor(() => expect(getByText("That change did not go through.")).toBeTruthy());
  });
});
