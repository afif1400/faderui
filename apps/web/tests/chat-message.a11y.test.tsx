import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ChatMessage, type ChatMessageStatus } from "@/components/ui/chat-message";

afterEach(cleanup);

const at = (minutes: number) => new Date(Date.UTC(2026, 11, 22, 9, minutes));

const entries = (agent: ReturnType<typeof createAgent>) =>
  agent.snapshot().filter((item) => item.component === "chat-message" && !item.offPage);

describe("ChatMessage", () => {
  test("passes axe, names each turn by author and time, and groups one author's turns", async () => {
    const { container, getAllByRole } = render(
      <div>
        <ChatMessage from="system">Atlas joined</ChatMessage>
        <ChatMessage from="user" author="Maya" time={at(1)}>
          Move us to annual billing.
        </ChatMessage>
        <ChatMessage from="user" author="Maya" time={at(2)}>
          Keep all 12 seats.
        </ChatMessage>
        <ChatMessage from="user" author="Maya" time={at(20)}>
          Much later.
        </ChatMessage>
        <ChatMessage author="Atlas" time={at(21)} status="streaming">
          <p>Working on it</p>
        </ChatMessage>
      </div>,
    );
    expect((await axe(container)).violations).toEqual([]);

    const turns = getAllByRole("article");
    expect(turns).toHaveLength(5);
    expect(turns[1]?.getAttribute("aria-labelledby")?.split(" ")).toHaveLength(2);
    const name = (turn: HTMLElement | undefined) =>
      (turn?.getAttribute("aria-labelledby") ?? "")
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent)
        .join(" ");
    expect(name(turns[1])).toContain("Maya");

    // The second turn continues the first; the third is too far apart; system lines never group.
    expect(turns.map((turn) => turn.hasAttribute("data-continued"))).toEqual([false, false, true, false, false]);
    // A continued turn keeps its name for screen readers.
    expect(name(turns[2])).toContain("Maya");
    expect(turns[4]?.textContent).toContain("Writing");
  });

  test("a failed turn says so, retries with a real button, and an empty retry is not rendered", async () => {
    let attempts = 0;
    function Thread({ refuse }: { refuse: boolean }) {
      return (
        <ChatMessage
          from="user"
          author="Maya"
          status="failed"
          onRetry={() => {
            attempts += 1;
            return !refuse;
          }}
        >
          Email the invoice
        </ChatMessage>
      );
    }
    const { container, getByRole, rerender } = render(<Thread refuse />);
    const live = () => container.querySelector("[aria-live]")?.textContent;
    expect(live()).toBe("Not sent");
    expect((await axe(container)).violations).toEqual([]);

    const retry = getByRole("button", { name: "Retry" });
    retry.focus();
    expect(document.activeElement).toBe(retry);
    await act(async () => {
      fireEvent.click(retry);
    });
    expect(attempts).toBe(1);
    // The app reported that it did not go through: the screen and the live region say so.
    await waitFor(() => expect(live()).toBe("Retry did not go through"));

    rerender(<Thread refuse={false} />);
    await act(async () => {
      fireEvent.click(getByRole("button", { name: "Retry" }));
    });
    await waitFor(() => expect(live()).toBe("Not sent"));

    // Without onRetry there is nothing to press.
    rerender(
      <ChatMessage from="user" status="failed">
        Email the invoice
      </ChatMessage>,
    );
    expect(container.querySelector("button")).toBeNull();
  });

  test("an agent reads role, author, status and text, and the text follows the body", async () => {
    const agent = createAgent();
    function Reply({ words }: { words: string }) {
      return (
        <ChatMessage author="Atlas" time={at(3)} status="streaming">
          <p>{words}</p>
          <span className="sr-only">Streaming</span>
          <svg aria-hidden="true">
            <title>icon</title>
          </svg>
        </ChatMessage>
      );
    }
    const { rerender } = render(<Reply words="Your plan" />);
    expect(entries(agent) as unknown[]).toEqual([
      {
        ref: expect.any(String),
        component: "chat-message",
        label: expect.stringContaining("Atlas"),
        role: "assistant",
        author: "Atlas",
        status: "streaming",
        text: "Your plan",
        time: "2026-12-22T09:03:00.000Z",
        actions: ["retry"],
      },
    ]);
    rerender(<Reply words="Your plan switches to annual" />);
    await waitFor(() => expect(String(entries(agent)[0]?.text)).toBe("Your plan switches to annual"));

    // The app can give the text itself, and the default author follows the role.
    rerender(
      <ChatMessage from="user" text="Plain words">
        <strong>Rich</strong> words
      </ChatMessage>,
    );
    await waitFor(() => expect(entries(agent)[0]).toMatchObject({ role: "user", author: "You", text: "Plain words" }));
  });

  test("an agent retries a failed turn, and is refused when there is nothing to retry or the app refuses", async () => {
    const agent = createAgent();
    function Turn({ initial, accept = true }: { initial: ChatMessageStatus; accept?: boolean }) {
      return (
        <ChatMessage from="user" author="Maya" status={initial} onRetry={() => Promise.resolve(accept)}>
          Email the invoice
        </ChatMessage>
      );
    }
    const { container, rerender } = render(<Turn initial="sent" />);
    const ref = () => entries(agent)[0]?.ref ?? "";

    const sent = await act(() => agent.act({ steps: [{ ref: ref(), action: "retry" }] }));
    expect(sent.ok).toBe(false);
    expect(sent.error?.message).toContain("only a failed message can be retried");

    rerender(<Turn initial="failed" accept={false} />);
    const refused = await act(() => agent.act({ steps: [{ ref: ref(), action: "retry" }] }));
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("did not send the message again");
    expect(container.querySelector("[aria-live]")?.textContent).toBe("Retry did not go through");

    rerender(<Turn initial="failed" />);
    const taken = await act(() => agent.act({ steps: [{ ref: ref(), action: "retry" }] }));
    expect(taken.ok).toBe(true);
    expect(container.querySelector("[aria-live]")?.textContent).toBe("Not sent");

    rerender(
      <ChatMessage from="user" status="failed">
        Email the invoice
      </ChatMessage>,
    );
    const none = await act(() => agent.act({ steps: [{ ref: ref(), action: "retry" }] }));
    expect(none.error?.message).toContain("offers no retry");
  });
});
