import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Button } from "@/components/ui/button";
import { createPreference, Preferences, usePreference } from "@/components/ui/preferences";

afterEach(cleanup);

describe("Preferences", () => {
  test("syncs data attributes on state changes, passes axe, and stays agent-operable", async () => {
    const density = createPreference({
      values: ["comfortable", "compact"],
      defaultValue: "comfortable",
      attribute: "data-density",
    });

    function Demo() {
      const { value } = usePreference(density);
      return (
        <Preferences preferences={[density]}>
          <div data-testid="scope">
            <Button onClick={() => density.set(value === "comfortable" ? "compact" : "comfortable")}>
              Toggle density
            </Button>
            <span data-testid="value">{value}</span>
          </div>
        </Preferences>
      );
    }

    const agent = createAgent();
    const { container, getByTestId } = render(<Demo />);

    expect((await axe(container)).violations).toEqual([]);
    expect(container.querySelector('[data-density="comfortable"]')).toBeTruthy();
    expect(getByTestId("value").textContent).toBe("comfortable");

    const entry = agent.snapshot().find((item) => item.component === "button" && item.label === "Toggle density");
    if (!entry) throw new Error("Expected Toggle density button in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "press" }] }),
    );
    expect(res.ok).toBe(true);
    expect(container.querySelector('[data-density="compact"]')).toBeTruthy();
    expect(getByTestId("value").textContent).toBe("compact");
  });
});
