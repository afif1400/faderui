import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { CopyButton } from "@/components/micro/copy-button";

afterEach(cleanup);

describe("CopyButton", () => {
  test("passes axe, copies via UI SDK agent, and refuses when disabled", async () => {
    const agent = createAgent();
    const copied: string[] = [];

    const { container, getByRole } = render(
      <div>
        <CopyButton value="bunx shadcn add @faderui/button" resetMs={0} onCopy={(v) => copied.push(v)}>
          Copy install
        </CopyButton>
        <CopyButton value="locked" disabled>
          Locked copy
        </CopyButton>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const snap = agent.snapshot();
    const entry = snap.find((item) => item.component === "copy-button" && item.label?.includes("Copy install"));
    if (!entry) throw new Error("Expected Copy install in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "copy" }] }),
    );
    expect(res.ok).toBe(true);
    expect(copied).toEqual(["bunx shadcn add @faderui/button"]);
    expect(getByRole("button", { name: /Copy install/ }).hasAttribute("data-copied")).toBe(true);

    const lockedEntry = agent
      .snapshot()
      .find((item) => item.component === "copy-button" && item.label?.includes("Locked copy"));
    if (!lockedEntry) throw new Error("Expected Locked copy in agent snapshot");
    const refused = await act(() =>
      agent.act({ steps: [{ ref: lockedEntry.ref, action: "copy" }] }),
    );
    expect(refused.ok).toBe(false);
  });
});
