import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Bold, Italic, Star, Underline } from "lucide-react";
import { Toggle, ToggleGroup, ToggleIcon } from "@/components/ui/toggle";

afterEach(cleanup);

describe("Toggle", () => {
  test("passes axe, handles standalone and group keyboard focus, and supports UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Toggle aria-label="Star item">
          <ToggleIcon>
            <Star />
          </ToggleIcon>
        </Toggle>

        <Toggle aria-label="Locked toggle" disabled defaultPressed>
          Locked
        </Toggle>

        <ToggleGroup multiple defaultValue={["bold"]} aria-label="Text formatting">
          <Toggle value="bold" aria-label="Bold">
            <ToggleIcon>
              <Bold />
            </ToggleIcon>
          </Toggle>
          <Toggle value="italic" aria-label="Italic">
            <ToggleIcon>
              <Italic />
            </ToggleIcon>
          </Toggle>
          <Toggle value="underline" aria-label="Underline" disabled>
            <ToggleIcon>
              <Underline />
            </ToggleIcon>
          </Toggle>
        </ToggleGroup>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const star = getByRole("button", { name: "Star item" });
    expect(star.getAttribute("aria-pressed")).toBe("false");
    act(() => {
      star.focus();
    });
    expect(document.activeElement).toBe(star);
    fireEvent.click(star);
    expect(star.getAttribute("aria-pressed")).toBe("true");

    const bold = getByRole("button", { name: "Bold" });
    const italic = getByRole("button", { name: "Italic" });
    act(() => {
      bold.focus();
    });
    fireEvent.keyDown(bold, { key: "ArrowRight" });
    expect(document.activeElement).toBe(italic);
    fireEvent.click(italic);
    expect(italic.getAttribute("aria-pressed")).toBe("true");

    const snap = agent.snapshot();
    const starEntry = snap.find(
      (item) => item.component === "toggle" && item.label === "Star item",
    );
    if (!starEntry) throw new Error("Expected Star item toggle in agent snapshot");

    const starRes = await act(() =>
      agent.act({ steps: [{ ref: starEntry.ref, action: "setPressed", args: [false] }] }),
    );
    expect(starRes.ok).toBe(true);
    expect(star.getAttribute("aria-pressed")).toBe("false");

    const groupEntry = snap.find(
      (item) => item.component === "toggle" && item.label === "Text formatting",
    );
    if (!groupEntry) throw new Error("Expected Text formatting toggle-group in agent snapshot");

    const groupRes = await act(() =>
      agent.act({ steps: [{ ref: groupEntry.ref, action: "setValue", args: [["italic"]] }] }),
    );
    expect(groupRes.ok).toBe(true);
    expect(bold.getAttribute("aria-pressed")).toBe("false");
    expect(italic.getAttribute("aria-pressed")).toBe("true");

    const lockedEntry = snap.find(
      (item) => item.component === "toggle" && item.label === "Locked toggle",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked toggle", action: "setPressed", args: [false] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });

  test("takes className as a function of its state on every part", () => {
    const { container } = render(
      <ToggleGroup aria-label="Styled" defaultValue={["bold"]} className={() => "fn-group"}>
        <Toggle
          value="bold"
          aria-label="Bold"
          className={(state) => (state.pressed ? "fn-pressed" : "fn-unpressed")}
        >
          <ToggleIcon className={() => "fn-icon"}>
            <Bold />
          </ToggleIcon>
        </Toggle>
      </ToggleGroup>,
    );
    expect(container.querySelector(".fn-group")?.className).toContain("bg-surface-2");
    expect(container.querySelector(".fn-pressed")?.className).toContain("inline-flex");
    expect(container.querySelector(".fn-icon")?.className).toContain("inline-flex");
  });
});
