import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ChatMessage, type ChatMessageStatus } from "@/components/ui/chat-message";
import { Conversation } from "@/components/ui/conversation";

afterEach(cleanup);

type Turn = { id: string; from: "user" | "assistant"; text: string; status?: ChatMessageStatus };

const BASE: Turn[] = [
  { id: "a", from: "user", text: "Why did the webhook retry twice?" },
  { id: "b", from: "assistant", text: "The first call timed out after 10 s, so the sender tried again." },
];

function Thread({ turns }: { turns: Turn[] }) {
  return (
    <Conversation className="h-80">
      {turns.map((turn) => (
        <ChatMessage
          key={turn.id}
          from={turn.from}
          author={turn.from === "user" ? "Maya" : "Atlas"}
          status={turn.status ?? "sent"}
          text={turn.text}
        >
          {turn.text}
        </ChatMessage>
      ))}
    </Conversation>
  );
}

const entryOf = (agent: ReturnType<typeof createAgent>) => {
  const entry = agent.snapshot().find((item) => item.component === "conversation" && !item.offPage);
  if (!entry) throw new Error("Expected a conversation entry in the agent snapshot");
  return entry;
};

/** happy-dom has no layout: give the log a tall content and a short view. */
function fakeGeometry(log: HTMLElement, { stubborn = false } = {}) {
  let top = 0;
  let height = 1000;
  Object.defineProperty(log, "clientHeight", { configurable: true, get: () => 100 });
  Object.defineProperty(log, "scrollHeight", { configurable: true, get: () => height });
  Object.defineProperty(log, "scrollTop", {
    configurable: true,
    get: () => top,
    set: (value: number) => {
      if (!stubborn) top = Math.max(0, Math.min(value, height - 100));
    },
  });
  return {
    setHeight(value: number) {
      height = value;
    },
    scrollTo(value: number) {
      top = value;
      fireEvent.scroll(log);
    },
  };
}

describe("Conversation", () => {
  test("is a named log that keeps streamed words quiet and announces finished replies", async () => {
    const { container, getByRole, rerender } = render(<Thread turns={BASE} />);
    expect((await axe(container)).violations).toEqual([]);
    const log = getByRole("log", { name: "Conversation" });
    expect(log.getAttribute("aria-live")).toBe("off");
    expect(log.tabIndex).toBe(0);
    const live = container.querySelector('[data-slot="conversation"] > [aria-live="polite"]') as HTMLElement;

    rerender(<Thread turns={[...BASE, { id: "c", from: "assistant", text: "Let me check", status: "streaming" }]} />);
    await waitFor(() => expect(live.textContent).toBe("Atlas is writing"));
    expect(log.getAttribute("aria-busy")).toBe("true");

    rerender(<Thread turns={[...BASE, { id: "c", from: "assistant", text: "Fixed: the timeout is now 30 s." }]} />);
    await waitFor(() => expect(live.textContent).toBe("Atlas: Fixed: the timeout is now 30 s."));
    expect(log.hasAttribute("aria-busy")).toBe(false);
  });

  test("counts messages that arrive while the person reads above, and the pill jumps back", async () => {
    const agent = createAgent();
    const { getByRole, queryByRole, rerender } = render(<Thread turns={BASE} />);
    const log = getByRole("log");
    const view = fakeGeometry(log);
    expect(entryOf(agent) as unknown).toEqual({
      ref: expect.any(String),
      component: "conversation",
      label: "Conversation",
      messageCount: 2,
      atEnd: true,
      unreadCount: 0,
      actions: ["jumpToEnd"],
    });

    view.scrollTo(900);
    view.scrollTo(400);
    await waitFor(() => expect(entryOf(agent)).toMatchObject({ atEnd: false }));
    expect(getByRole("button", { name: "Jump to latest" })).toBeTruthy();

    rerender(<Thread turns={[...BASE, { id: "c", from: "assistant", text: "One more thing." }]} />);
    await waitFor(() => expect(entryOf(agent)).toMatchObject({ messageCount: 3, unreadCount: 1 }));
    // Reading above, the view stays where the person left it.
    expect(log.scrollTop).toBe(400);
    const pill = getByRole("button", { name: "Jump to latest, 1 new" });

    fireEvent.click(pill);
    await waitFor(() => expect(entryOf(agent)).toMatchObject({ atEnd: true, unreadCount: 0 }));
    expect(log.scrollTop).toBe(900);
    // The pill leaves, and cannot be pressed while it fades.
    await waitFor(() => {
      const leaving = queryByRole("button", { name: /Jump to latest/ });
      expect(leaving === null || leaving.closest("[inert]") !== null).toBe(true);
    });

    // The person's own message brings them back to the newest, without counting as unread.
    view.scrollTo(300);
    rerender(
      <Thread
        turns={[...BASE, { id: "c", from: "assistant", text: "One more thing." }, { id: "d", from: "user", text: "Thanks" }]}
      />,
    );
    await waitFor(() => expect(entryOf(agent)).toMatchObject({ messageCount: 4, atEnd: true, unreadCount: 0 }));
    expect(log.scrollTop).toBe(900);
  });

  test("keeps following after a wheel with nowhere to scroll and after a tap during a reply", async () => {
    const reply = (id: string): Turn => ({ id, from: "assistant", text: `Reply ${id}` });
    const { getByRole, rerender } = render(<Thread turns={BASE} />);
    const log = getByRole("log");
    const view = fakeGeometry(log);

    // The chat still fits its box, so a wheel up over it moves nothing.
    view.setHeight(100);
    fireEvent.wheel(log, { deltaY: -40 });
    view.setHeight(600);
    rerender(<Thread turns={[...BASE, reply("c")]} />);
    await waitFor(() => expect(log.scrollTop).toBe(500));

    // A tap holds the view while the reply grows under it, then following goes on.
    fireEvent.touchStart(log);
    view.setHeight(800);
    rerender(<Thread turns={[...BASE, reply("c"), reply("d")]} />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 60)));
    expect(log.scrollTop).toBe(500);
    fireEvent.touchEnd(window);
    expect(log.scrollTop).toBe(700);

    // A drag up lets go.
    fireEvent.touchStart(log);
    view.scrollTo(300);
    fireEvent.touchEnd(window);
    view.setHeight(900);
    rerender(<Thread turns={[...BASE, reply("c"), reply("d"), reply("e")]} />);
    await waitFor(() => expect(getByRole("button", { name: "Jump to latest, 1 new" })).toBeTruthy());
    expect(log.scrollTop).toBe(300);
  });

  test("an agent jumps to the end, and the step fails when the view does not move", async () => {
    const agent = createAgent();
    const { getByRole, rerender } = render(<Thread turns={BASE} />);
    const log = getByRole("log");
    const view = fakeGeometry(log);
    view.scrollTo(900);
    view.scrollTo(200);
    rerender(<Thread turns={[...BASE, { id: "c", from: "assistant", text: "Below the fold." }]} />);
    await waitFor(() => expect(entryOf(agent)).toMatchObject({ atEnd: false, unreadCount: 1 }));
    const { ref } = entryOf(agent);

    const jumped = await act(() => agent.act({ steps: [{ ref, action: "jumpToEnd" }] }));
    expect(jumped.ok).toBe(true);
    expect(log.scrollTop).toBe(900);
    await waitFor(() => expect(entryOf(agent)).toMatchObject({ atEnd: true, unreadCount: 0 }));

    // A view that refuses to scroll is reported, not claimed.
    fakeGeometry(log, { stubborn: true });
    fireEvent.scroll(log);
    await waitFor(() => expect(entryOf(agent)).toMatchObject({ atEnd: false }));
    const refused = await act(() => agent.act({ steps: [{ ref, action: "jumpToEnd" }] }));
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("did not reach the latest message");
  });
});
