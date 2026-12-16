import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  HoverCard,
  HoverCardArrow,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";

afterEach(cleanup);

describe("HoverCard", () => {
  test("passes axe while open, dismisses on Escape, and works via UI SDK agent", async () => {
    const agent = createAgent();

    const { getByRole, queryByText } = render(
      <HoverCard delay={0} closeDelay={0}>
        <HoverCardTrigger href="https://example.com/people/maya-lin">@mayalin</HoverCardTrigger>
        <HoverCardContent>
          <HoverCardArrow />
          <p>Maya Lin</p>
          <p>Design engineer building motion systems.</p>
        </HoverCardContent>
      </HoverCard>,
    );

    const link = getByRole("link", { name: "@mayalin" });
    expect(link.getAttribute("href")).toBe("https://example.com/people/maya-lin");
    expect(queryByText("Maya Lin")).toBeNull();

    const snap = agent.snapshot();
    const entry = snap.find((item) => item.component === "hover-card");
    if (!entry) throw new Error("Expected hover-card in agent snapshot");

    const opened = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "open" }] }),
    );
    expect(opened.ok).toBe(true);
    expect(queryByText("Maya Lin")).toBeTruthy();
    expect(
      (await axe(document.body, { rules: { region: { enabled: false } } })).violations,
    ).toEqual([]);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(queryByText("Maya Lin")).toBeNull();

    const reopened = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "open" }] }),
    );
    expect(reopened.ok).toBe(true);
    expect(queryByText("Maya Lin")).toBeTruthy();

    const closed = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "close" }] }),
    );
    expect(closed.ok).toBe(true);
    expect(queryByText("Maya Lin")).toBeNull();
  });

  test("takes className as a function of the state on every part", () => {
    render(
      <HoverCard defaultOpen>
        <HoverCardTrigger href="#profile" className={(state) => `fn-trigger-${state.open}`}>
          Profile
        </HoverCardTrigger>
        <HoverCardContent className={() => "fn-content"}>
          <HoverCardArrow className={() => "fn-arrow"} />
          Preview
        </HoverCardContent>
      </HoverCard>,
    );

    const parts = ["trigger-true", "content", "arrow"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });
});
