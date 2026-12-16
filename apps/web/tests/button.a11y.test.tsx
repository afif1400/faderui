import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Button } from "@/components/ui/button";

afterEach(cleanup);

describe("Button", () => {
  test("passes axe and runs actions through the UI SDK agent bridge", async () => {
    const agent = createAgent();
    let clicks = 0;

    const { container, getByRole } = render(
      <div>
        <Button onClick={() => { clicks += 1; }}>Save changes</Button>
        <Button disabled>Disabled action</Button>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const snap = agent.snapshot();
    const save = snap.find((entry) => entry.component === "button" && entry.label === "Save changes");
    expect(save).toBeDefined();
    expect(getByRole("button", { name: "Save changes" }).getAttribute("type")).toBe("button");

    const result = await act(() =>
      agent.act({ steps: [{ ref: "Save changes", action: "press" }] }),
    );
    expect(result.ok).toBe(true);
    expect(clicks).toBe(1);

    const refused = await act(() =>
      agent.act({ steps: [{ ref: "Disabled action", action: "press" }] }),
    );
    expect(refused.ok).toBe(false);
  });

  test("passes a function className its state and keeps its own classes", () => {
    const { getByRole } = render(
      <Button disabled className={(state) => (state.disabled ? "fn-disabled" : "fn-enabled")}>
        Save
      </Button>,
    );

    const button = getByRole("button", { name: "Save" });
    expect(button.classList.contains("fn-disabled")).toBe(true);
    expect(button.classList.contains("rounded-full")).toBe(true);
  });
});
