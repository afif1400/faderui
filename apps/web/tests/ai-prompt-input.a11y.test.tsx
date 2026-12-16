import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { AiPromptInput, type PromptAttachment } from "@/components/ui/ai-prompt-input";

afterEach(cleanup);

function TestComposer({ initialStatus = "idle" }: { initialStatus?: "idle" | "streaming" }) {
  const [status, setStatus] = useState<"idle" | "streaming">(initialStatus);
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<PromptAttachment[]>([
    { id: "a1", name: "switch.tsx", meta: "2 KB" },
  ]);

  return (
    <div>
      <AiPromptInput
        status={status}
        attachments={attachments}
        onRemoveAttachment={(id) => setAttachments((prev) => prev.filter((item) => item.id !== id))}
        onSubmit={(prompt) => {
          setSubmitted((prev) => [...prev, prompt]);
          setStatus("streaming");
        }}
        onStop={() => setStatus("idle")}
      />
      <output data-testid="submitted">{submitted.join("|")}</output>
      <output data-testid="status">{status}</output>
    </div>
  );
}

describe("AiPromptInput", () => {
  test("passes axe, handles typing/attachments/stop, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const { container, getByTestId } = render(
      <div>
        <TestComposer />
        <AiPromptInput disabled defaultValue="Locked" />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const scoped = within(container);
    const removeBtn = scoped.getByRole("button", { name: "Remove attachment: switch.tsx" });
    fireEvent.click(removeBtn);
    await waitFor(() => {
      expect(scoped.queryByText("switch.tsx") === null).toBe(true);
    });

    const snap = agent.snapshot();
    const entries = snap.filter((item) => item.component === "ai-prompt-input");
    expect(entries.length).toBe(2);

    const active = entries[0];
    const locked = entries[1];
    if (!active || !locked) throw new Error("Expected two ai-prompt-input entries");

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "setValue", args: ["Build a dialog"] }] }),
    );
    expect(setRes.ok).toBe(true);

    const submitRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "submit", args: [] }] }),
    );
    expect(submitRes.ok).toBe(true);
    expect(getByTestId("submitted").textContent).toBe("Build a dialog");
    expect(getByTestId("status").textContent).toBe("streaming");
    expect((await axe(container)).violations).toEqual([]);

    const stopRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "stop", args: [] }] }),
    );
    expect(stopRes.ok).toBe(true);
    expect(getByTestId("status").textContent).toBe("idle");

    const refused = await act(() =>
      agent.act({ steps: [{ ref: locked.ref, action: "submit", args: [] }] }),
    );
    expect(refused.ok).toBe(false);
  });

  test("names the composer, unless the app names it", () => {
    const { container } = render(
      <div>
        <AiPromptInput />
        <AiPromptInput labels={{ formLabel: "Composer" }} />
        <AiPromptInput aria-label="Reply" />
      </div>,
    );

    const names = within(container)
      .getAllByRole("group")
      .map((group) => group.getAttribute("aria-label"));
    expect(names).toEqual(["Prompt composer", "Composer", "Reply"]);
  });

  test("shows the parent's text when value is controlled", () => {
    function Short() {
      const [value, setValue] = useState("");
      return (
        <AiPromptInput
          labels={{ inputLabel: "Short" }}
          value={value}
          onValueChange={(next) => setValue(next.slice(0, 3))}
        />
      );
    }
    const { getByRole } = render(
      <div>
        <AiPromptInput labels={{ inputLabel: "Fixed" }} value="fixed" />
        <Short />
        <AiPromptInput labels={{ inputLabel: "Free" }} defaultValue="start" />
      </div>,
    );
    const typed = (name: string, text: string) => {
      const field = getByRole("textbox", { name }) as HTMLTextAreaElement;
      fireEvent.input(field, { target: { value: text } });
      return field.value;
    };

    expect(typed("Fixed", "other")).toBe("fixed");
    expect(typed("Short", "abcdef")).toBe("abc");
    expect(typed("Free", "anything")).toBe("anything");
  });

  test("shows the Enter hint only while Enter submits, or the app's own hint", () => {
    const { container, rerender } = render(<AiPromptInput />);
    expect(container.textContent).toContain("Enter to send");

    rerender(<AiPromptInput submitOnEnter={false} />);
    expect(container.textContent).not.toContain("Enter to send");

    rerender(<AiPromptInput submitOnEnter={false} labels={{ shortcutHint: "Ctrl+Enter to send" }} />);
    expect(container.textContent).toContain("Ctrl+Enter to send");
  });

  test("lets the text grow to a maxHeight above the default", () => {
    const height = Object.getOwnPropertyDescriptor(Element.prototype, "scrollHeight");
    Object.defineProperty(Element.prototype, "scrollHeight", { configurable: true, value: 900 });
    try {
      const { getByRole } = render(<AiPromptInput maxHeight={400} />);
      const field = getByRole("textbox") as HTMLTextAreaElement;
      expect([field.style.height, field.style.maxHeight]).toEqual(["400px", "400px"]);
      expect(field.className).not.toContain("max-h-");
    } finally {
      if (height) Object.defineProperty(Element.prototype, "scrollHeight", height);
    }
  });
});
