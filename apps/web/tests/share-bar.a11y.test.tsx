import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ShareBar } from "@/components/micro/share-bar";

afterEach(cleanup);

describe("ShareBar", () => {
  test("passes axe, morphs into actions, copies link via agent, and refuses when disabled", async () => {
    const agent = createAgent();
    const copied: string[] = [];

    const { container, getByRole, queryByRole } = render(
      <div>
        <ShareBar
          url="https://example.com/posts/motion"
          title="Motion post"
          resetMs={0}
          onCopyLink={(url) => copied.push(url)}
        />
        <ShareBar url="https://example.com/locked" disabled labels={{ share: "Locked share" }} />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const trigger = getByRole("button", { name: "Share" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(trigger);
    expect(getByRole("button", { name: /Copy link/ })).toBeDefined();
    expect((await axe(container)).violations).toEqual([]);

    const closeBtn = getByRole("button", { name: "Close share actions" });
    fireEvent.click(closeBtn);
    await waitFor(() => {
      expect(Boolean(queryByRole("button", { name: "Close share actions" }))).toBe(false);
    });

    const entries = agent.snapshot().filter((item) => item.component === "share-bar");
    const activeEntry = entries[0];
    const lockedEntry = entries[1];
    if (!activeEntry || !lockedEntry) throw new Error("Expected share-bar entries in agent snapshot");

    const openAndCopy = await act(() =>
      agent.act({
        steps: [
          { ref: activeEntry.ref, action: "open" },
          { ref: activeEntry.ref, action: "copyLink" },
        ],
      }),
    );
    expect(openAndCopy.ok).toBe(true);
    expect(copied).toEqual(["https://example.com/posts/motion"]);

    const closeRes = await act(() =>
      agent.act({ steps: [{ ref: activeEntry.ref, action: "close" }] }),
    );
    expect(closeRes.ok).toBe(true);

    const refused = await act(() =>
      agent.act({ steps: [{ ref: lockedEntry.ref, action: "open" }] }),
    );
    expect(refused.ok).toBe(false);
  });
});
