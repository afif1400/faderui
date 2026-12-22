import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { type ModelEffort, ModelSelector, type ModelSelectorModel } from "@/components/ui/model-selector";

afterEach(cleanup);

const MODELS: ModelSelectorModel[] = [
  {
    id: "lumen-pro",
    name: "Lumen Pro",
    provider: "Northwind Labs",
    description: "Careful long-form reasoning for hard refactors.",
    abilities: ["reasoning", "tools", "long-context"],
    contextWindow: 400_000,
    price: "$12 / M",
    efforts: ["low", "medium", "high"],
  },
  {
    id: "lumen-swift",
    name: "Lumen Swift",
    provider: "Northwind Labs",
    description: "Quick answers and edits.",
    abilities: ["tools", "vision"],
    contextWindow: 128_000,
  },
  {
    id: "quill-max",
    name: "Quill Max",
    provider: "Harbor AI",
    abilities: ["reasoning"],
    contextWindow: 1_000_000,
    efforts: ["minimal", "low", "medium", "high", "max"],
    defaultEffort: "high",
  },
  { id: "quill-mini", name: "Quill Mini", provider: "Harbor AI", disabled: true },
];

const entries = (agent: ReturnType<typeof createAgent>) =>
  agent.snapshot().filter((item) => !item.offPage && (item.component === "select" || item.component === "segmented-control"));

describe("ModelSelector", () => {
  test("passes axe closed and open, and searches by name, provider or ability", async () => {
    const { container, getByRole, findByRole, queryByRole } = render(
      <ModelSelector models={MODELS} defaultValue="lumen-pro" />,
    );
    expect((await axe(container)).violations).toEqual([]);
    const trigger = getByRole("combobox", { name: "Model" });
    expect(trigger.textContent).toContain("Lumen Pro");
    expect(getByRole("radiogroup", { name: "Effort" })).toBeTruthy();

    await act(async () => {
      trigger.focus();
      fireEvent.keyDown(trigger, { key: "ArrowDown" });
    });
    const search = await findByRole("combobox", { name: "Search models" });
    expect((await axe(container)).violations).toEqual([]);
    const visible = () =>
      [...document.querySelectorAll<HTMLElement>('[role="option"]')]
        .filter((option) => !option.closest("[hidden]"))
        .map((option) => option.querySelector("[data-slot='select-item-text']")?.textContent);

    expect(visible().length).toBe(4);
    await act(async () => fireEvent.input(search, { target: { value: "vision" } }));
    expect(visible()).toEqual(["Lumen Swift"]);
    await act(async () => fireEvent.input(search, { target: { value: "harbor" } }));
    expect(visible()).toEqual(["Quill Max", "Quill Mini"]);
    await act(async () => fireEvent.input(search, { target: { value: "zzz" } }));
    expect(visible()).toEqual([]);
    expect(document.body.textContent).toContain("No model matches “zzz”");
    expect(queryByRole("option", { name: /Lumen Pro/ })).toBe(null);
  });

  test("an agent reads the model and effort, lists the choices, and picks one", async () => {
    const agent = createAgent();
    const { getByRole, queryByRole } = render(<ModelSelector models={MODELS} defaultValue="lumen-swift" />);
    const [model] = entries(agent);
    expect(model).toMatchObject({ component: "select", label: "Model", value: "lumen-swift" });
    // A model with no effort levels shows no effort control.
    expect(queryByRole("radiogroup", { name: "Effort" })).toBe(null);

    const found = await agent.query({ within: "Model" });
    if ("error" in found) throw new Error(found.error);
    expect(found[0]?.items?.map((item) => item.label)).toEqual(["Lumen Pro", "Lumen Swift", "Quill Max", "Quill Mini"]);

    const picked = await act(() => agent.act({ steps: [{ ref: "Model", action: "setValue", args: ["Quill Max"] }] }));
    expect(picked.ok).toBe(true);
    expect(getByRole("combobox", { name: "Model" }).textContent).toContain("Quill Max");
    // Quill Max starts on its own default effort.
    expect(entries(agent).find((item) => item.component === "segmented-control")).toMatchObject({
      label: "Effort",
      value: "high",
    });

    const effort = await act(() => agent.act({ steps: [{ ref: "Effort", action: "setValue", args: ["max"] }] }));
    expect(effort.ok).toBe(true);
    expect(getByRole("radio", { name: "Max" }).getAttribute("aria-checked")).toBe("true");

    // A disabled model cannot be picked.
    const refused = await act(() => agent.act({ steps: [{ ref: "Model", action: "setValue", args: ["Quill Mini"] }] }));
    expect(refused.ok).toBe(false);
    expect(getByRole("combobox", { name: "Model" }).textContent).toContain("Quill Max");
  });

  test("a controlled selector that refuses the change keeps the old model and effort", async () => {
    const agent = createAgent();
    function Held() {
      const [effort, setEffort] = useState<ModelEffort | null>("low");
      return (
        <ModelSelector
          models={MODELS}
          value="lumen-pro"
          effort={effort}
          onEffortChange={(next) => {
            if (next !== "high") setEffort(next);
          }}
        />
      );
    }
    const { getByRole } = render(<Held />);
    const result = await act(() => agent.act({ steps: [{ ref: "Model", action: "setValue", args: ["lumen-swift"] }] }));
    expect(getByRole("combobox", { name: "Model" }).textContent).toContain("Lumen Pro");
    expect(entries(agent)[0]).toMatchObject({ value: "lumen-pro" });
    // The app kept its model, so the agent is told the step did not take.
    expect(result.ok).toBe(false);
    expect(result.error?.message).toContain("didn't take");

    await act(() => agent.act({ steps: [{ ref: "Effort", action: "setValue", args: ["high"] }] }));
    expect(getByRole("radio", { name: "Low" }).getAttribute("aria-checked")).toBe("true");
    await act(() => agent.act({ steps: [{ ref: "Effort", action: "setValue", args: ["medium"] }] }));
    expect(getByRole("radio", { name: "Medium" }).getAttribute("aria-checked")).toBe("true");
  });

  test("disabled blocks people and agents", async () => {
    const agent = createAgent();
    const { getByRole } = render(<ModelSelector models={MODELS} defaultValue="lumen-pro" disabled />);
    const trigger = getByRole("combobox", { name: "Model" });
    expect(trigger.hasAttribute("disabled") || trigger.getAttribute("aria-disabled") === "true").toBe(true);
    expect(entries(agent).every((entry) => entry.disabled === true)).toBe(true);
    const refused = await act(() => agent.act({ steps: [{ ref: "Model", action: "setValue", args: ["quill-max"] }] }));
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("takes no setValue now");
    expect(trigger.textContent).toContain("Lumen Pro");
  });
});
