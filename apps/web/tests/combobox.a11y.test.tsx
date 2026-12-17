import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Combobox,
  ComboboxArrow,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxChipsOverflow,
  ComboboxClear,
  ComboboxContent,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIcon,
  ComboboxItemIndicator,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
  ComboboxSelectAll,
  ComboboxSeparator,
  ComboboxStatus,
  ComboboxTrigger,
  ComboboxValue,
  ComboboxValueIcon,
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

  test("passes a function className to every part", () => {
    render(
      <div>
        <Combobox multiple defaultOpen defaultValue={["react"]} defaultQuery="a" filter={false}>
          <ComboboxLabel className={() => "fn-label"}>Stack</ComboboxLabel>
          <ComboboxChips className={() => "fn-chips"}>
            <ComboboxChip value="react" className={() => "fn-chip"}>
              React
              <ComboboxChipRemove className={() => "fn-chip-remove"} />
            </ComboboxChip>
            <ComboboxChipsOverflow className={() => "fn-overflow"} />
            <ComboboxInput className={() => "fn-input"} />
          </ComboboxChips>
          <ComboboxTrigger className={() => "fn-trigger"} />
          <ComboboxClear className={() => "fn-clear"} />
          <ComboboxContent className={() => "fn-content"}>
            <ComboboxArrow className={() => "fn-arrow"} />
            <ComboboxStatus className={() => "fn-status"} />
            <ComboboxEmpty className={() => "fn-empty"} />
            <ComboboxList className={() => "fn-list"}>
              <ComboboxSelectAll className={() => "fn-select-all"}>All</ComboboxSelectAll>
              <ComboboxGroup className={() => "fn-group"}>
                <ComboboxGroupLabel className={() => "fn-group-label"}>Web</ComboboxGroupLabel>
                <ComboboxItem value="react" label="React" className={() => "fn-item"}>
                  <ComboboxItemIcon className={() => "fn-item-icon"}>*</ComboboxItemIcon>
                  <ComboboxItemText className={() => "fn-item-text"} />
                  <ComboboxItemIndicator className={() => "fn-item-indicator"} />
                </ComboboxItem>
              </ComboboxGroup>
              <ComboboxSeparator className={() => "fn-separator"} />
              <ComboboxItem value="astro" label="Astro" />
              <ComboboxCreate onCreate={() => {}} className={() => "fn-create"} />
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <Combobox defaultOpen defaultValue="astro">
          <ComboboxValueIcon className={() => "fn-value-icon"} />
          <ComboboxInput aria-label="Framework" />
          <ComboboxContent>
            <ComboboxList>
              <ComboboxItem value="astro" label="Astro">
                <ComboboxItemIcon>*</ComboboxItemIcon>
                <ComboboxItemText />
              </ComboboxItem>
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>,
    );

    const parts = [
      "label", "input", "trigger", "clear", "chips", "chip", "chip-remove", "overflow",
      "content", "list", "item", "item-text", "item-indicator", "item-icon", "select-all",
      "create", "group", "group-label", "separator", "empty", "status", "arrow", "value-icon",
    ];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("shows the kept check only on selected options", () => {
    const { getByRole } = render(
      <Combobox defaultOpen defaultValue="react" onValueChange={(value) => value?.toUpperCase()}>
        <ComboboxInput aria-label="Framework" />
        <ComboboxContent>
          <ComboboxList>
            {OPTIONS.map((item) => (
              <ComboboxItem key={item.value} value={item.value} label={item.label}>
                <ComboboxItemText />
                <ComboboxItemIndicator keepMounted />
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>,
    );

    const checkHidden = (name: string) =>
      getByRole("option", { name })
        .querySelector('[data-slot="combobox-item-indicator"] svg')
        ?.classList.contains("invisible");
    expect(checkHidden("React")).toBe(false);
    expect(checkHidden("Astro")).toBe(true);
  });

  test("a select-all row with no text shows the selectAll label", () => {
    const { getAllByRole, getByRole } = render(
      <Combobox multiple defaultOpen labels={{ selectAll: "Alle" }}>
        <ComboboxInput aria-label="Stack" />
        <ComboboxContent>
          <ComboboxList>
            <ComboboxSelectAll />
            <ComboboxSelectAll>Everything</ComboboxSelectAll>
            <ComboboxItem value="react" label="React" />
          </ComboboxList>
        </ComboboxContent>
      </Combobox>,
    );
    const rows = getAllByRole("option").slice(0, 2);
    expect(rows.map((row) => row.textContent)).toEqual(["Alle", "Everything"]);
    expect(getByRole("option", { name: "Alle" })).toBe(rows[0]);
  });
});
