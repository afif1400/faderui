import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ThinkingIndicator } from "@/components/ui/thinking-indicator";

afterEach(cleanup);

/** What a screen reader gets from the status region: everything not hidden from it. */
function spoken(el: Element) {
  const copy = el.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"], style')) hidden.remove();
  return copy.textContent?.replace(/\s+/g, " ").trim();
}

describe("ThinkingIndicator", () => {
  test("passes axe, says only its label, and takes no focus", async () => {
    const { container, getByRole, rerender } = render(
      <ThinkingIndicator label="Reading 3 files" startedAt={Date.now() - 5_000} />,
    );
    const status = getByRole("status", { name: "Reading 3 files" });
    expect((await axe(container)).violations).toEqual([]);
    expect(spoken(status)).toBe("Reading 3 files");
    // The clock is on screen, but hidden from the live region so it is never read as it ticks.
    await waitFor(() => expect(status.textContent).toContain("5s"));
    expect(spoken(status)).toBe("Reading 3 files");
    expect(container.querySelectorAll("button, a[href], input, [tabindex]").length).toBe(0);

    rerender(<ThinkingIndicator label="Checking totals" startedAt={Date.now() - 5_000} />);
    expect(getByRole("status").getAttribute("aria-labelledby")).toBeTruthy();
    await waitFor(() => expect(spoken(getByRole("status"))).toBe("Checking totals"));
    expect((await axe(container)).violations).toEqual([]);
  });

  test("shows the time only after the delay, in seconds and then minutes", async () => {
    const { getByRole, rerender } = render(<ThinkingIndicator startedAt={Date.now() - 2_000} />);
    const status = getByRole("status", { name: "Thinking" });
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(status.textContent).not.toMatch(/\ds/);

    rerender(<ThinkingIndicator startedAt={Date.now() - 125_000} />);
    await waitFor(() => expect(getByRole("status").textContent).toContain("2m 05s"));

    rerender(<ThinkingIndicator startedAt={Date.now() - 7_000} showElapsedAfter={0} labels={{ seconds: "{seconds} sec" }} />);
    await waitFor(() => expect(getByRole("status").textContent).toContain("7 sec"));

    // A blank label falls back to the default rather than an unnamed status.
    rerender(<ThinkingIndicator label="  " />);
    expect(getByRole("status", { name: "Thinking" })).toBeTruthy();
  });

  test("hands its line to the reply when the first words arrive", async () => {
    const { container, queryByRole, getByText, rerender } = render(
      <ThinkingIndicator label="Searching the docs">
        <p>The answer is 42.</p>
      </ThinkingIndicator>,
    );
    expect(container.textContent).not.toContain("The answer is 42.");
    rerender(
      <ThinkingIndicator label="Searching the docs" done>
        <p>The answer is 42.</p>
      </ThinkingIndicator>,
    );
    expect(getByText("The answer is 42.")).toBeTruthy();
    await waitFor(() => expect(queryByRole("status") === null).toBe(true));
    expect((await axe(container)).violations).toEqual([]);
  });

  test("an agent reads the label and the elapsed seconds, and has nothing to press", async () => {
    const agent = createAgent();
    const { rerender } = render(<ThinkingIndicator label="Reading 3 files" startedAt={Date.now() - 12_400} />);
    const read = () => agent.snapshot().filter((item) => item.component === "thinking-indicator" && !item.offPage);

    await waitFor(() =>
      expect(read() as unknown[]).toEqual([
        {
          ref: expect.any(String),
          component: "thinking-indicator",
          label: "Reading 3 files",
          elapsed: 12,
          actions: [],
        },
      ]),
    );

    await act(async () => rerender(<ThinkingIndicator label="Writing the summary" />));
    expect(read()[0]).toMatchObject({ label: "Writing the summary", elapsed: null });

    for (const action of ["press", "setValue", "stop"]) {
      const step = await act(() => agent.act({ steps: [{ ref: "Writing the summary", action }] }));
      expect(step.ok).toBe(false);
    }

    await act(async () => rerender(<ThinkingIndicator label="Writing the summary" done />));
    await waitFor(() => expect(read().length).toBe(0));
  });
});
