import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { act, cleanup, render, screen } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  createSelectController,
  type ListData,
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { tickSound } from "@/lib/sounds/tick";

afterEach(cleanup);

const OPTIONS = [
  { value: "spring-press", label: "Spring press" },
  { value: "popup-spring", label: "Popup spring" },
  { value: "ease-out", label: "Ease out" },
];

describe("Select", () => {
  test("passes axe and selects options cleanly through the UI SDK agent bridge", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <Field name="preset">
        <FieldLabel>Motion preset</FieldLabel>
        <Select items={OPTIONS} defaultValue="spring-press">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>,
    );

    expect((await axe(container)).violations).toEqual([]);
    const trigger = getByRole("combobox", { name: "Motion preset" });
    expect(trigger.textContent).toContain("Spring press");

    const snap = agent.snapshot();
    const selectEntry = snap.find((item) => item.component === "select");
    if (!selectEntry) throw new Error("Expected select in agent snapshot");

    const opened = await act(() =>
      agent.act({ steps: [{ ref: selectEntry.ref, action: "setOpen", args: [true] }] }),
    );
    expect(opened.ok).toBe(true);
    expect((await axe(container)).violations).toEqual([]);

    const res = await act(() =>
      agent.act({ steps: [{ ref: selectEntry.ref, action: "setValue", args: ["ease-out"] }] }),
    );
    expect(res.ok).toBe(true);
    expect(trigger.textContent).toContain("Ease out");
  });

  test("takes className as a function of its state on every part", () => {
    render(
      <Select defaultOpen>
        <SelectLabel className={() => "fn-label"}>Preset</SelectLabel>
        <SelectTrigger className={() => "fn-trigger"}>
          <SelectValue className={() => "fn-value"} />
        </SelectTrigger>
        <SelectContent className={() => "fn-content"}>
          <SelectGroup className={() => "fn-group"}>
            <SelectGroupLabel className={() => "fn-group-label"}>Curves</SelectGroupLabel>
            <SelectItem value="ease-out" className={() => "fn-item"}>
              Ease out
            </SelectItem>
          </SelectGroup>
          <SelectSeparator className={() => "fn-separator"} />
        </SelectContent>
      </Select>,
    );

    for (const part of ["label", "trigger", "value", "content", "group", "group-label", "item", "separator"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });

  test("an empty SelectContent renders items in the same parts as SelectItem children", async () => {
    render(
      <Select defaultOpen defaultValue="ease-out">
        <SelectTrigger aria-label="Preset" />
        <SelectContent aria-label="Presets">
          <SelectItem value="ease-out">Ease out</SelectItem>
        </SelectContent>
      </Select>,
    );
    const written = screen.getAllByRole("option")[0]?.className;
    cleanup();

    const items: ListData = [
      { value: "ease-out", label: "Ease out" },
      { type: "separator" },
      { type: "group", label: "Springs", items: ["press", { value: "popup", label: "Popup", disabled: true }] },
    ];
    render(
      <Select defaultOpen defaultValue="ease-out" items={items}>
        <SelectTrigger aria-label="Preset" />
        <SelectContent aria-label="Presets" />
      </Select>,
    );
    const options = screen.getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual(["Ease out", "press", "Popup"]);
    for (const option of options) expect(option.className).toBe(written ?? "");
    expect(options[0]?.querySelector("svg")).toBeTruthy();
    expect(options[2]?.getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("group", { name: "Springs" })).toBeTruthy();
    expect((await axe(screen.getByRole("listbox"))).violations).toEqual([]);
  });

  test("sound plays only when the new value is kept", async () => {
    const play = spyOn(tickSound, "play").mockImplementation(() => {});
    const controller = createSelectController();
    let refuse = true;
    render(
      <Select
        controller={controller}
        defaultValue="spring-press"
        sound
        onValueChange={(_, details) => {
          if (refuse) details.cancel();
        }}
      >
        <SelectTrigger aria-label="Preset" />
        <SelectContent>
          {OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>,
    );
    const choose = () =>
      act(async () => {
        controller.setValue("ease-out");
      });

    await choose();
    expect(play).toHaveBeenCalledTimes(0);
    refuse = false;
    await choose();
    expect(play).toHaveBeenCalledTimes(1);
    play.mockRestore();
  });
});
