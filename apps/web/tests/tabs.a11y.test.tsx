import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";

afterEach(cleanup);

describe("Tabs", () => {
  test("passes axe, navigates with arrow keys, and switches tabs via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole, getByText } = render(
      <Tabs defaultValue="motion">
        <TabsList aria-label="Settings">
          <TabsTab value="motion">Motion</TabsTab>
          <TabsTab value="tokens">Tokens</TabsTab>
          <TabsTab value="locked" disabled>
            Locked
          </TabsTab>
        </TabsList>
        <TabsPanel value="motion">Motion panel content</TabsPanel>
        <TabsPanel value="tokens">Tokens panel content</TabsPanel>
        <TabsPanel value="locked">Locked panel content</TabsPanel>
      </Tabs>,
    );

    expect((await axe(container)).violations).toEqual([]);
    expect(getByText("Motion panel content")).toBeTruthy();

    const motionTab = getByRole("tab", { name: "Motion" });
    motionTab.focus();
    fireEvent.keyDown(motionTab, { key: "ArrowRight" });
    expect(getByRole("tab", { name: "Tokens" }).getAttribute("aria-selected")).toBe("true");
    expect(getByText("Tokens panel content")).toBeTruthy();

    const snap = agent.snapshot();
    const tabsEntry = snap.find((item) => item.component === "tabs");
    if (!tabsEntry) throw new Error("Expected tabs in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: tabsEntry.ref, action: "select", args: ["motion"] }] }),
    );
    expect(res.ok).toBe(true);
    expect(getByRole("tab", { name: "Motion" }).getAttribute("aria-selected")).toBe("true");
  });
});
