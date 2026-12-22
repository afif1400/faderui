import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { MessageActions, type MessageFeedback } from "@/components/ui/message-actions";

let written: string[] = [];
const clipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
function setClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
}

beforeEach(() => {
  written = [];
  setClipboard(async (text) => {
    written.push(text);
  });
});

afterEach(() => {
  cleanup();
  if (clipboard) Object.defineProperty(navigator, "clipboard", clipboard);
  else Reflect.deleteProperty(navigator, "clipboard");
});

const entryOf = (agent: ReturnType<typeof createAgent>) => {
  const entry = agent.snapshot().find((item) => item.component === "message-actions" && !item.offPage);
  if (!entry) throw new Error("Expected a message-actions entry in the agent snapshot");
  return entry;
};

const live = (container: HTMLElement) => container.querySelector("[aria-live]")?.textContent;

describe("MessageActions", () => {
  test("passes axe, is one tab stop with arrow keys, and shows only what the app allows", async () => {
    const { container, getByRole, queryByRole, rerender } = render(
      <MessageActions copyText="Hello" onFeedbackChange={() => {}} onRegenerate={() => {}} onEdit={() => {}} />,
    );
    expect((await axe(container)).violations).toEqual([]);
    const toolbar = getByRole("toolbar", { name: "Message actions" });
    const buttons = [...toolbar.querySelectorAll("button")];
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Copy",
      "Helpful",
      "Not helpful",
      "Regenerate",
      "Edit",
    ]);
    expect(buttons.map((button) => button.tabIndex)).toEqual([0, -1, -1, -1, -1]);

    buttons[0]?.focus();
    fireEvent.keyDown(buttons[0] as HTMLElement, { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[1] as HTMLElement);
    fireEvent.keyDown(buttons[1] as HTMLElement, { key: "End" });
    expect(document.activeElement).toBe(buttons[4] as HTMLElement);
    fireEvent.keyDown(buttons[4] as HTMLElement, { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[0] as HTMLElement);

    // No copy text, no regenerate, no edit: those buttons are not rendered.
    rerender(<MessageActions />);
    expect(queryByRole("button", { name: "Copy" })).toBeNull();
    expect(queryByRole("button", { name: "Regenerate" })).toBeNull();
    // A verdict nobody listens to would do nothing, so its buttons go too.
    expect(queryByRole("button", { name: "Helpful" })).toBeNull();
    rerender(<MessageActions key="fresh" defaultFeedback="up" onFeedbackChange={() => {}} />);
    expect(queryByRole("button", { name: "Helpful" })?.getAttribute("aria-pressed")).toBe("true");
  });

  test("good and bad feedback exclude each other and can be taken back", async () => {
    const seen: MessageFeedback[] = [];
    const { container, getByRole } = render(<MessageActions onFeedbackChange={(next) => seen.push(next)} />);
    const up = getByRole("button", { name: "Helpful" });
    const down = getByRole("button", { name: "Not helpful" });

    fireEvent.click(up);
    expect(up.getAttribute("aria-pressed")).toBe("true");
    expect(down.getAttribute("aria-pressed")).toBe("false");
    await waitFor(() => expect(live(container)).toBe("Marked helpful"));

    fireEvent.click(down);
    expect(up.getAttribute("aria-pressed")).toBe("false");
    expect(down.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(down);
    expect(down.getAttribute("aria-pressed")).toBe("false");
    await waitFor(() => expect(live(container)).toBe("Feedback removed"));
    expect(seen).toEqual(["up", "down", null]);
    expect((await axe(container)).violations).toEqual([]);
  });

  test("a refused or unanswered verdict says it was not saved, on screen and to an agent", async () => {
    const agent = createAgent();
    const { container, getByRole, unmount } = render(
      <MessageActions onFeedbackChange={(_next, details) => details.cancel()} />,
    );
    fireEvent.click(getByRole("button", { name: "Helpful" }));
    expect(getByRole("button", { name: "Helpful" }).getAttribute("aria-pressed")).toBe("false");
    await waitFor(() => expect(live(container)).toBe("Feedback was not saved"));
    const refused = await act(() => agent.act({ steps: [{ ref: entryOf(agent).ref, action: "setFeedback", args: ["up"] }] }));
    expect(refused.ok).toBe(false);
    unmount();

    // Controlled, and the app never passes the verdict back.
    const second = render(<MessageActions feedback={null} onFeedbackChange={() => {}} />);
    fireEvent.click(second.getByRole("button", { name: "Not helpful" }));
    expect(second.getByRole("button", { name: "Not helpful" }).getAttribute("aria-pressed")).toBe("false");
    await waitFor(() => expect(live(second.container)).toBe("Feedback was not saved"), { timeout: 2000 });

    // Controlled, and the app takes it.
    function Kept() {
      const [value, setValue] = useState<MessageFeedback>(null);
      return <MessageActions feedback={value} onFeedbackChange={setValue} />;
    }
    second.unmount();
    const third = render(<Kept />);
    fireEvent.click(third.getByRole("button", { name: "Not helpful" }));
    expect(third.getByRole("button", { name: "Not helpful" }).getAttribute("aria-pressed")).toBe("true");
    await waitFor(() => expect(live(third.container)).toBe("Marked not helpful"));
  });

  test("copy writes the reply, and a refused clipboard says so on screen and to an agent", async () => {
    const agent = createAgent();
    const copied: string[] = [];
    const { container, getByRole } = render(
      <MessageActions copyText="Annual plan from Dec 30" resetMs={0} onCopy={(text) => copied.push(text)} />,
    );
    await act(async () => {
      fireEvent.click(getByRole("button", { name: "Copy" }));
    });
    expect(written).toEqual(["Annual plan from Dec 30"]);
    expect(copied).toEqual(["Annual plan from Dec 30"]);
    expect(live(container)).toBe("Copied");
    expect(entryOf(agent).copied).toBe(true);

    setClipboard(() => Promise.reject(new Error("denied")));
    const refused = await act(() => agent.act({ steps: [{ ref: entryOf(agent).ref, action: "copy" }] }));
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("did not allow a write to the clipboard");
    expect(live(container)).toBe("Could not copy");
    expect(entryOf(agent).copied).toBe(false);
    expect(copied).toHaveLength(1);
  });

  test("an agent reads the verdict and the offer, runs actions, and is refused what is missing or disabled", async () => {
    const agent = createAgent();
    let regenerated = 0;
    const shared: string[] = [];
    function Row({ disabled = false, failShare = false }: { disabled?: boolean; failShare?: boolean }) {
      return (
        <MessageActions
          copyText="Reply"
          onFeedbackChange={() => {}}
          disabled={disabled}
          onRegenerate={() => {
            regenerated += 1;
          }}
          actions={[
            {
              id: "share",
              label: "Share",
              icon: <svg aria-hidden="true" />,
              onSelect: () => {
                shared.push("share");
                return !failShare;
              },
            },
          ]}
        />
      );
    }
    const { container, getByRole, rerender } = render(<Row />);
    expect(entryOf(agent) as unknown).toEqual({
      ref: expect.any(String),
      component: "message-actions",
      label: "Message actions",
      feedback: null,
      copied: false,
      disabled: false,
      items: [
        { value: "copy", label: "Copy" },
        { value: "helpful", label: "Helpful" },
        { value: "not-helpful", label: "Not helpful" },
        { value: "regenerate", label: "Regenerate" },
        { value: "share", label: "Share" },
      ],
      actions: ["setFeedback", "clearFeedback", "copy", "regenerate", "edit", "run"],
    });
    const ref = entryOf(agent).ref;

    const liked = await act(() => agent.act({ steps: [{ ref, action: "setFeedback", args: ["helpful"] }] }));
    expect(liked.ok).toBe(true);
    expect(getByRole("button", { name: "Helpful" }).getAttribute("aria-pressed")).toBe("true");
    expect(entryOf(agent).feedback).toBe("up");
    const cleared = await act(() => agent.act({ steps: [{ ref, action: "clearFeedback" }] }));
    expect(cleared.ok).toBe(true);
    expect(getByRole("button", { name: "Helpful" }).getAttribute("aria-pressed")).toBe("false");

    const again = await act(() => agent.act({ steps: [{ ref, action: "regenerate" }] }));
    expect(again.ok).toBe(true);
    expect(regenerated).toBe(1);
    const share = await act(() => agent.act({ steps: [{ ref, action: "run", args: ["Share"] }] }));
    expect(share.ok).toBe(true);
    expect(shared).toEqual(["share"]);

    const noEdit = await act(() => agent.act({ steps: [{ ref, action: "edit" }] }));
    expect(noEdit.error?.message).toContain("offers no edit");
    const unknown = await act(() => agent.act({ steps: [{ ref, action: "run", args: ["Translate"] }] }));
    expect(unknown.error?.message).toContain("It offers: copy, helpful, not-helpful, regenerate, share.");

    rerender(<Row failShare />);
    const failed = await act(() => agent.act({ steps: [{ ref, action: "run", args: ["share"] }] }));
    expect(failed.ok).toBe(false);
    expect(live(container)).toBe("Share did not go through");

    rerender(<Row disabled />);
    expect((getByRole("button", { name: "Copy" }) as HTMLButtonElement).disabled).toBe(true);
    const blocked = await act(() => agent.act({ steps: [{ ref, action: "run", args: ["share"] }] }));
    expect(blocked.ok).toBe(false);
    expect(shared).toHaveLength(2);
  });
});
