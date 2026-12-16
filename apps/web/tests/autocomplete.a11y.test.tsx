import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Autocomplete,
  AutocompleteArrow,
  AutocompleteClear,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemIcon,
  AutocompleteItemText,
  AutocompleteLabel,
  AutocompleteList,
  AutocompleteSeparator,
  AutocompleteStatus,
  AutocompleteTrigger,
} from "@/components/ui/autocomplete";

afterEach(cleanup);

const FRUITS = ["Apple", "Apricot", "Mango", "Peach"];

describe("Autocomplete", () => {
  test("passes axe, filters suggestions, clears input, and works via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Autocomplete openOnFocus>
          <AutocompleteLabel>Favorite fruit</AutocompleteLabel>
          <AutocompleteInput placeholder="Type a fruit" />
          <AutocompleteClear />
          <AutocompleteTrigger />
          <AutocompleteContent>
            <AutocompleteEmpty />
            <AutocompleteList>
              {FRUITS.map((fruit) => (
                <AutocompleteItem key={fruit} value={fruit}>
                  <AutocompleteItemText />
                </AutocompleteItem>
              ))}
            </AutocompleteList>
          </AutocompleteContent>
        </Autocomplete>

        <Autocomplete disabled defaultValue="Mango">
          <AutocompleteLabel>Locked fruit</AutocompleteLabel>
          <AutocompleteInput />
        </Autocomplete>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const input = getByRole("combobox", { name: "Favorite fruit" }) as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.input(input, { target: { value: "Man" } });
    expect((await axe(document.body, { rules: { region: { enabled: false } } })).violations).toEqual([]);

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input.value).toBe("Mango");

    const clearBtn = getByRole("button", { name: "Clear text" });
    fireEvent.click(clearBtn);
    expect(input.value).toBe("");

    const snap = agent.snapshot();
    const activeEntry = snap.find(
      (item) => item.component === "autocomplete" && item.label === "Favorite fruit",
    );
    if (!activeEntry) throw new Error("Expected Favorite fruit autocomplete in agent snapshot");

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: activeEntry.ref, action: "setValue", args: ["Peach"] }] }),
    );
    expect(setRes.ok).toBe(true);
    expect(input.value).toBe("Peach");

    const lockedEntry = snap.find(
      (item) => item.component === "autocomplete" && item.label === "Locked fruit",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked fruit", action: "setValue", args: ["Apple"] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });

  test("passes a function className to every part", () => {
    render(
      <Autocomplete defaultOpen defaultValue="a" filter={false}>
        <AutocompleteLabel className={() => "fn-label"}>Fruit</AutocompleteLabel>
        <AutocompleteInput className={() => "fn-input"} />
        <AutocompleteTrigger className={() => "fn-trigger"} />
        <AutocompleteClear className={() => "fn-clear"} />
        <AutocompleteContent className={() => "fn-content"}>
          <AutocompleteArrow className={() => "fn-arrow"} />
          <AutocompleteStatus className={() => "fn-status"} />
          <AutocompleteEmpty className={() => "fn-empty"} />
          <AutocompleteList className={() => "fn-list"}>
            <AutocompleteGroup className={() => "fn-group"}>
              <AutocompleteGroupLabel className={() => "fn-group-label"}>Sweet</AutocompleteGroupLabel>
              <AutocompleteItem value="Apple" className={() => "fn-item"}>
                <AutocompleteItemIcon className={() => "fn-item-icon"}>*</AutocompleteItemIcon>
                <AutocompleteItemText className={() => "fn-item-text"} />
              </AutocompleteItem>
            </AutocompleteGroup>
            <AutocompleteSeparator className={() => "fn-separator"} />
            <AutocompleteItem value="Mango" />
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>,
    );

    const parts = [
      "label", "input", "trigger", "clear", "content", "list", "item", "item-text",
      "item-icon", "group", "group-label", "separator", "empty", "status", "arrow",
    ];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });
});
