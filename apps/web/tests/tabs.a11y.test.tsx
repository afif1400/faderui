import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { createTabsController, Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { tickSound } from "@/lib/sounds/tick";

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

  test("takes className as a function of its state on every part", () => {
    const { container } = render(
      <Tabs defaultValue="a" className={() => "fn-root"}>
        <TabsList aria-label="Styled" showIndicator={false} className={() => "fn-list"}>
          <TabsTab value="a" className={(state) => (state.selected ? "fn-tab-selected" : "fn-tab")}>
            A
          </TabsTab>
          <TabsTab value="b" className={(state) => (state.selected ? "fn-tab-selected" : "fn-tab")}>
            B
          </TabsTab>
          <TabsIndicator className={() => "fn-indicator"} />
        </TabsList>
        <TabsPanel value="a" className={() => "fn-panel"}>
          Panel
        </TabsPanel>
      </Tabs>,
    );
    expect(container.querySelector(".fn-root")?.className).toContain("grid");
    expect(container.querySelector(".fn-list")?.className).toContain("inline-flex");
    expect(container.querySelector(".fn-tab-selected")?.textContent).toBe("A");
    expect(container.querySelector(".fn-tab")?.textContent).toBe("B");
    expect(container.querySelector(".fn-indicator")?.className).toContain("absolute");
    expect(container.querySelector(".fn-panel")?.className).toContain("w-full");
  });

  test("plays its sound only when the change is kept", () => {
    const play = spyOn(tickSound, "play").mockImplementation(() => {});
    let refuse = true;
    const { getByRole } = render(
      <Tabs
        defaultValue="a"
        sound
        onValueChange={(_value, details) => {
          if (refuse) details.cancel();
        }}
      >
        <TabsList aria-label="Sounds">
          <TabsTab value="a">A</TabsTab>
          <TabsTab value="b">B</TabsTab>
        </TabsList>
      </Tabs>,
    );
    fireEvent.click(getByRole("tab", { name: "B" }));
    expect(getByRole("tab", { name: "A" }).getAttribute("aria-selected")).toBe("true");
    expect(play).toHaveBeenCalledTimes(0);

    refuse = false;
    fireEvent.click(getByRole("tab", { name: "B" }));
    expect(getByRole("tab", { name: "B" }).getAttribute("aria-selected")).toBe("true");
    expect(play).toHaveBeenCalledTimes(1);
    play.mockRestore();
  });

  test("selects a tab from the controller it exports", () => {
    const controller = createTabsController();
    const { getByRole } = render(
      <Tabs defaultValue="a" controller={controller}>
        <TabsList aria-label="Sections">
          <TabsTab value="a">A</TabsTab>
          <TabsTab value="b">B</TabsTab>
        </TabsList>
        <TabsPanel value="a">One</TabsPanel>
        <TabsPanel value="b">Two</TabsPanel>
      </Tabs>,
    );
    act(() => void controller.select("b"));
    expect(getByRole("tab", { name: "B" }).getAttribute("aria-selected")).toBe("true");
  });
});
