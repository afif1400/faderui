import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxClear,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@/components/ui/combobox";

afterEach(cleanup);

const OPTIONS = [
  { value: "react", label: "React" },
  { value: "tanstack", label: "TanStack Start" },
  { value: "astro", label: "Astro" },
];

const optionLabel = (value: string) =>
  OPTIONS.find((item) => item.value === value)?.label ?? value;

describe("Combobox", () => {
  test("passes axe in single and multi-select chip modes, removes chips, and works via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole, queryByRole } = render(
      <div>
        <Combobox defaultValue="react" itemToLabel={optionLabel}>
          <ComboboxLabel>Primary framework</ComboboxLabel>
          <ComboboxInput />
          <ComboboxClear />
          <ComboboxTrigger />
          <ComboboxContent>
            <ComboboxEmpty />
            <ComboboxList>
              {OPTIONS.map((item) => (
                <ComboboxItem key={item.value} value={item.value} label={item.label}>
                  <ComboboxItemText />
                  <ComboboxItemIndicator />
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>

        <Combobox multiple defaultValue={["react", "astro"]} itemToLabel={optionLabel}>
          <ComboboxLabel>Stack tags</ComboboxLabel>
          <ComboboxChips>
            <ComboboxValue>
              {(state) =>
                (state.value as string[]).map((val, index) => (
                  <ComboboxChip key={val} value={val}>
                    <span>{state.labels[index]}</span>
                    <ComboboxChipRemove />
                  </ComboboxChip>
                ))
              }
            </ComboboxValue>
            <ComboboxInput placeholder="Add..." />
          </ComboboxChips>
          <ComboboxContent>
            <ComboboxEmpty />
            <ComboboxList>
              {OPTIONS.map((item) => (
                <ComboboxItem key={item.value} value={item.value} label={item.label}>
                  <ComboboxItemText />
                  <ComboboxItemIndicator />
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>

        <Combobox disabled defaultValue="astro" itemToLabel={optionLabel}>
          <ComboboxLabel>Locked framework</ComboboxLabel>
          <ComboboxInput />
        </Combobox>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const removeAstro = getByRole("button", { name: "Remove Astro" });
    fireEvent.click(removeAstro);
    expect(queryByRole("button", { name: "Remove Astro" })).toBeNull();

    const snap = agent.snapshot();
    const singleEntry = snap.find(
      (item) => item.component === "combobox" && item.label === "Primary framework",
    );
    if (!singleEntry) throw new Error("Expected Primary framework combobox in agent snapshot");

    const openRes = await act(() =>
      agent.act({ steps: [{ ref: singleEntry.ref, action: "setOpen", args: [true] }] }),
    );
    expect(openRes.ok).toBe(true);
    expect((await axe(document.body, { rules: { region: { enabled: false } } })).violations).toEqual([]);

    const selectRes = await act(() =>
      agent.act({ steps: [{ ref: singleEntry.ref, action: "setValue", args: ["tanstack"] }] }),
    );
    expect(selectRes.ok).toBe(true);
    const primaryInput = getByRole("combobox", { name: "Primary framework" }) as HTMLInputElement;
    expect(primaryInput.value).toBe("TanStack Start");

    const lockedEntry = snap.find(
      (item) => item.component === "combobox" && item.label === "Locked framework",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked framework", action: "setValue", args: ["react"] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });
});
