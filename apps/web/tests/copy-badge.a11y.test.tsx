import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { CopyBadge } from "@/components/micro/copy-badge";

afterEach(cleanup);

describe("CopyBadge", () => {
  test("passes axe, copies via UI SDK agent, and refuses when disabled", async () => {
    const agent = createAgent();
    const copied: string[] = [];

    const { container, getByRole } = render(
      <div>
        <CopyBadge value="pk_live_1234" resetMs={0} onCopy={(v) => copied.push(v)} />
        <CopyBadge value="locked_key" disabled />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const entry = agent
      .snapshot()
      .find((item) => item.component === "copy-badge" && item.label?.includes("pk_live_1234"));
    if (!entry) throw new Error("Expected pk_live_1234 in agent snapshot");

    const res = await act(() => agent.act({ steps: [{ ref: entry.ref, action: "copy" }] }));
    expect(res.ok).toBe(true);
    expect(copied).toEqual(["pk_live_1234"]);
    expect(getByRole("button", { name: /pk_live_1234/ }).hasAttribute("data-copied")).toBe(true);

    const locked = agent
      .snapshot()
      .find((item) => item.component === "copy-badge" && item.label?.includes("locked_key"));
    if (!locked) throw new Error("Expected locked_key in agent snapshot");

    const refused = await act(() => agent.act({ steps: [{ ref: locked.ref, action: "copy" }] }));
    expect(refused.ok).toBe(false);
  });
});
