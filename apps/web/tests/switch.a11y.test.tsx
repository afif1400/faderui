import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import { createSwitchController, Switch, SwitchThumb } from "@/components/ui/switch";
import { snapSound } from "@/lib/sounds/snap";

afterEach(cleanup);

describe("Switch", () => {
  test("passes axe, accepts focus, toggles on activation, and supports UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Field>
          <FieldLabel>Spring motion</FieldLabel>
          <Switch />
        </Field>
        <Field disabled>
          <FieldLabel>Locked setting</FieldLabel>
          <Switch defaultChecked />
        </Field>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const control = getByRole("switch", { name: "Spring motion" });
    expect(control.getAttribute("aria-checked")).toBe("false");

    act(() => {
      control.focus();
    });
    expect(document.activeElement).toBe(control);
    fireEvent.click(control);
    expect(control.getAttribute("aria-checked")).toBe("true");

    const entry = agent.snapshot().find((item) => item.component === "switch" && item.label === "Spring motion");
    if (!entry) throw new Error("Expected Spring motion switch in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setChecked", args: [false] }] }),
    );
    expect(res.ok).toBe(true);
    expect(control.getAttribute("aria-checked")).toBe("false");

    const refused = await act(() =>
      agent.act({ steps: [{ ref: "Locked setting", action: "setChecked", args: [false] }] }),
    );
    expect(refused.ok).toBe(false);
  });

  test("takes className as a function of its state on both parts", () => {
    const { container } = render(
      <Switch
        aria-label="Styled"
        defaultChecked
        className={(state) => (state.checked ? "root-checked" : "root-unchecked")}
      >
        <SwitchThumb className={(state) => (state.checked ? "thumb-checked" : "thumb-unchecked")} />
      </Switch>,
    );
    expect(container.querySelector(".root-checked")?.className).toContain("rounded-full");
    expect(container.querySelector(".thumb-checked")?.className).toContain("rounded-full");

    fireEvent.click(container.querySelector(".root-checked") as HTMLElement);
    expect(container.querySelector(".root-unchecked")).toBeTruthy();
  });

  test("plays its sound only when the change is kept", () => {
    const play = spyOn(snapSound, "play").mockImplementation(() => {});
    const { getByRole } = render(
      <div>
        <Switch aria-label="Refused" sound onCheckedChange={(_checked, details) => details.cancel()} />
        <Switch aria-label="Kept" sound />
      </div>,
    );
    fireEvent.click(getByRole("switch", { name: "Refused" }));
    expect(getByRole("switch", { name: "Refused" }).getAttribute("aria-checked")).toBe("false");
    expect(play).toHaveBeenCalledTimes(0);

    fireEvent.click(getByRole("switch", { name: "Kept" }));
    expect(play).toHaveBeenCalledTimes(1);
    play.mockRestore();
  });

  test("toggles from the controller it exports", () => {
    const controller = createSwitchController();
    const { getByRole } = render(<Switch aria-label="Wi-Fi" controller={controller} />);
    act(() => void controller.toggle());
    expect(getByRole("switch").getAttribute("aria-checked")).toBe("true");
  });
});
