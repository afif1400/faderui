import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { StreamingText } from "@/components/ui/streaming-text";

afterEach(cleanup);

describe("StreamingText", () => {
  test("passes axe, supports instant mode, and exposes pause/resume/complete/restart via UI SDK agent", async () => {
    const agent = createAgent();
    let completed = 0;
    const sample = "Agent operable streaming output.";

    const { container } = render(
      <div>
        <StreamingText
          text={sample}
          intervalMs={500}
          showControls
          onComplete={() => {
            completed += 1;
          }}
        />
        <StreamingText text="Instant output" instant />
      </div>,
    );

    expect(container.textContent).toContain("Instant output");
    expect((await axe(container)).violations).toEqual([]);

    const entries = agent.snapshot().filter((item) => item.component === "streaming-text");
    const active = entries[0];
    if (!active) throw new Error("Expected streaming-text entry in agent snapshot");

    const pauseRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "pause", args: [] }] }),
    );
    expect(pauseRes.ok).toBe(true);

    const resumeRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "resume", args: [] }] }),
    );
    expect(resumeRes.ok).toBe(true);

    const completeRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "complete", args: [] }] }),
    );
    expect(completeRes.ok).toBe(true);
    expect(container.textContent).toContain(sample);
    expect(completed).toBe(1);

    // Pausing an already-complete stream is refused cleanly.
    const refused = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "pause", args: [] }] }),
    );
    expect(refused.ok).toBe(false);

    const restartRes = await act(() =>
      agent.act({ steps: [{ ref: active.ref, action: "restart", args: [] }] }),
    );
    expect(restartRes.ok).toBe(true);
    expect((await axe(container)).violations).toEqual([]);
  });

  test("runs onComplete once for instant text, again for new text, and on an instant replay", async () => {
    const agent = createAgent();
    let calls = 0;
    const onComplete = () => {
      calls += 1;
    };
    const { rerender } = render(<StreamingText text="" instant onComplete={onComplete} />);
    expect(calls).toBe(0);
    rerender(<StreamingText text="one two" instant onComplete={onComplete} />);
    expect(calls).toBe(1);
    rerender(<StreamingText text="one two" instant onComplete={onComplete} />);
    expect(calls).toBe(1);
    rerender(<StreamingText text="one two three" instant onComplete={onComplete} />);
    expect(calls).toBe(2);

    const entry = agent.snapshot().find((item) => item.component === "streaming-text");
    if (!entry) throw new Error("Expected streaming-text entry in agent snapshot");
    await act(() => agent.act({ steps: [{ ref: entry.ref, action: "restart", args: [] }] }));
    expect(calls).toBe(3);
  });

  test("runs onComplete when a stream that is still running becomes instant, and not twice", async () => {
    let calls = 0;
    const props = { text: "one two", intervalMs: 5000, onComplete: () => (calls += 1) };
    const { rerender } = render(<StreamingText {...props} />);
    expect(calls).toBe(0);
    rerender(<StreamingText {...props} instant />);
    expect(calls).toBe(1);
    rerender(<StreamingText {...props} />);
    rerender(<StreamingText {...props} instant />);
    expect(calls).toBe(1);
  });

  test("names its group with regionLabel unless the app names it", async () => {
    const { container, getByRole } = render(
      <div>
        <StreamingText text="one" instant labels={{ regionLabel: "Answer" }} />
        <StreamingText text="two" instant aria-label="Summary" />
      </div>,
    );
    expect(getByRole("group", { name: "Answer" }).textContent).toContain("one");
    expect(getByRole("group", { name: "Summary" }).textContent).toContain("two");
    expect((await axe(container)).violations).toEqual([]);
  });
});
