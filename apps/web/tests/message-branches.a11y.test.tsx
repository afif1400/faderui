import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { MessageBranches, type MessageBranchesProps } from "@/components/ui/message-branches";

afterEach(cleanup);

const REPLIES = ["First draft", "Second draft", "Third draft"];

function Controlled({ refuse = false, ...props }: Partial<MessageBranchesProps> & { refuse?: boolean }) {
  const [value, setValue] = useState(1);
  return (
    <MessageBranches
      {...props}
      value={value}
      onValueChange={(next) => {
        if (!refuse) setValue(next);
      }}
    >
      {REPLIES.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </MessageBranches>
  );
}

describe("MessageBranches", () => {
  test("passes axe, steps with buttons and arrow keys, and stops at the ends", async () => {
    const seen: number[] = [];
    const { container, getByRole, getByText } = render(
      <MessageBranches onValueChange={(value) => seen.push(value)}>
        {REPLIES.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </MessageBranches>,
    );
    expect((await axe(container)).violations).toEqual([]);
    // Opens on the newest version.
    expect(getByText("Third draft")).toBeTruthy();
    const pager = getByRole("group", { name: "Version 3 of 3" });
    const previous = getByRole("button", { name: "Previous version" });
    const next = getByRole("button", { name: "Next version" });
    expect(next.getAttribute("aria-disabled")).toBe("true");
    expect(previous.hasAttribute("aria-disabled")).toBe(false);

    fireEvent.click(next);
    expect(seen).toEqual([]);

    fireEvent.click(previous);
    expect(getByText("Second draft")).toBeTruthy();
    fireEvent.keyDown(pager, { key: "ArrowLeft" });
    expect(getByText("First draft")).toBeTruthy();
    expect(previous.getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(pager, { key: "ArrowLeft" });
    fireEvent.keyDown(pager, { key: "End" });
    expect(getByText("Third draft")).toBeTruthy();
    fireEvent.keyDown(pager, { key: "Home" });
    expect(seen).toEqual([2, 1, 3, 1]);
    expect(getByRole("group", { name: "Version 1 of 3" })).toBeTruthy();
    await waitFor(() => expect(container.querySelector("[aria-live]")?.textContent).toBe("Version 1 of 3"));
    expect((await axe(container)).violations).toEqual([]);
  });

  test("renders no pager for one version, and the agent is not shown it", () => {
    const agent = createAgent();
    const { queryByRole, getByText } = render(
      <MessageBranches>
        <p>Only draft</p>
      </MessageBranches>,
    );
    expect(getByText("Only draft")).toBeTruthy();
    expect(queryByRole("button") === null).toBe(true);
    expect(agent.snapshot().some((item) => item.component === "message-branches")).toBe(false);
  });

  test("a new version waits for the person unless the app asks to follow", async () => {
    const { getByText, getByRole, rerender, container } = render(
      <MessageBranches defaultValue={1}>
        <p>First draft</p>
        <p>Second draft</p>
      </MessageBranches>,
    );
    rerender(
      <MessageBranches defaultValue={1}>
        <p>First draft</p>
        <p>Second draft</p>
        <p>Third draft</p>
      </MessageBranches>,
    );
    expect(getByText("First draft")).toBeTruthy();
    expect(getByRole("group", { name: "Version 1 of 3" })).toBeTruthy();
    await waitFor(() => expect(container.querySelector("[aria-live]")?.textContent).toBe("Version 3 is ready"));

    cleanup();
    const follow = render(
      <MessageBranches defaultValue={1} followLatest>
        <p>First draft</p>
        <p>Second draft</p>
      </MessageBranches>,
    );
    follow.rerender(
      <MessageBranches defaultValue={1} followLatest>
        <p>First draft</p>
        <p>Second draft</p>
        <p>Third draft</p>
      </MessageBranches>,
    );
    await waitFor(() => expect(follow.getByText("Third draft")).toBeTruthy());
  });

  test("an agent reads the version and the count, and goes to one", async () => {
    const agent = createAgent();
    const { getByText } = render(<Controlled aria-label="Reply versions" />);
    const read = () => agent.snapshot().find((item) => item.component === "message-branches" && !item.offPage);
    expect(read()).toEqual({
      ref: expect.any(String),
      component: "message-branches",
      label: "Reply versions",
      value: 1,
      count: 3,
      disabled: false,
      actions: ["goTo", "next", "previous"],
    });

    const went = await act(() => agent.act({ steps: [{ ref: "Reply versions", action: "goTo", args: [3] }] }));
    expect(went.ok).toBe(true);
    expect(getByText("Third draft")).toBeTruthy();
    expect(read()).toMatchObject({ value: 3 });

    const back = await act(() => agent.act({ steps: [{ ref: "Reply versions", action: "previous" }] }));
    expect(back.ok).toBe(true);
    expect(getByText("Second draft")).toBeTruthy();

    for (const step of [
      { ref: "Reply versions", action: "goTo", args: [7] },
      { ref: "Reply versions", action: "goTo", args: ["2"] },
    ]) {
      const refused = await act(() => agent.act({ steps: [step] }));
      expect(refused.ok).toBe(false);
    }
    expect(getByText("Second draft")).toBeTruthy();
  });

  test("refuses when the app keeps its version or the item is disabled", async () => {
    const agent = createAgent();
    const kept = render(<Controlled aria-label="Kept" refuse />);
    const refused = await act(() => agent.act({ steps: [{ ref: "Kept", action: "next" }] }));
    expect(refused.ok).toBe(false);
    expect(kept.getByText("First draft")).toBeTruthy();
    fireEvent.click(kept.getByRole("button", { name: "Next version" }));
    expect(kept.getByText("First draft")).toBeTruthy();
    expect(kept.container.querySelector("[aria-live]")?.textContent).toBe("");
    cleanup();

    const locked = render(<Controlled aria-label="Locked" disabled />);
    const blocked = await act(() => agent.act({ steps: [{ ref: "Locked", action: "goTo", args: [2] }] }));
    expect(blocked.ok).toBe(false);
    // The bridge reads `disabled` from the entry and offers nothing while it holds.
    expect(blocked.error?.message).toContain("takes no goTo");
    expect(locked.getByText("First draft")).toBeTruthy();
    fireEvent.click(locked.getByRole("button", { name: "Next version" }));
    expect(locked.getByText("First draft")).toBeTruthy();

    // A cancel from the callback refuses an uncontrolled move too.
    cleanup();
    const canceled = render(
      <MessageBranches aria-label="Canceled" onValueChange={(_value, details) => details.cancel()}>
        <p>First draft</p>
        <p>Second draft</p>
      </MessageBranches>,
    );
    const no = await act(() => agent.act({ steps: [{ ref: "Canceled", action: "previous" }] }));
    expect(no.ok).toBe(false);
    expect(canceled.getByText("Second draft")).toBeTruthy();
  });
});
