import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import type { ComponentProps } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandItemText,
  CommandList,
  CommandSeparator,
  CommandShortcut,
  CommandStatus,
} from "@/components/ui/command";

afterEach(cleanup);

describe("Command", () => {
  test("passes axe, filters items, handles loading/empty states, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const ran: string[] = [];

    const { container, getByRole, getByText, rerender } = render(
      <Command onAction={(value) => ran.push(value)}>
        <CommandInput />
        <CommandStatus />
        <CommandEmpty />
        <CommandList>
          <CommandGroup>
            <CommandGroupLabel>Actions</CommandGroupLabel>
            <CommandItem value="profile" shortcut="mod+p">
              <CommandItemText>Profile</CommandItemText>
              <CommandShortcut />
            </CommandItem>
            <CommandItem value="billing" keywords={["invoice"]}>
              <CommandItemText>Billing</CommandItemText>
            </CommandItem>
            <CommandItem value="disabled-cmd" disabled>
              <CommandItemText>Disabled command</CommandItemText>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
        </CommandList>
      </Command>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const input = getByRole("combobox", { name: "Search commands" });
    fireEvent.change(input, { target: { value: "inv" } });
    expect(getByRole("option", { name: "Billing" })).toBeTruthy();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(ran).toEqual(["billing"]);

    // Empty state appears when nothing matches
    fireEvent.change(input, { target: { value: "zzzzzz" } });
    expect(getByText("No matching commands.")).toBeTruthy();

    // Escape clears search query
    fireEvent.keyDown(input, { key: "Escape" });
    expect((input as HTMLInputElement).value).toBe("");

    // Agent snapshot & act
    const snap = agent.snapshot();
    const cmdEntry = snap.find((item) => item.component === "command");
    if (!cmdEntry) throw new Error("Expected command in agent snapshot");

    const runRes = await act(() =>
      agent.act({ steps: [{ ref: cmdEntry.ref, action: "run", args: ["profile"] }] }),
    );
    expect(runRes.ok).toBe(true);
    expect(ran).toEqual(["billing", "profile"]);

    // Disabled command cannot run via agent
    const refused = await act(() =>
      agent.act({ steps: [{ ref: cmdEntry.ref, action: "run", args: ["disabled-cmd"] }] }),
    );
    expect(refused.ok).toBe(false);

    // Loading state renders localized status and passes axe
    rerender(
      <Command status="loading" onAction={(value) => ran.push(value)}>
        <CommandInput />
        <CommandStatus />
        <CommandEmpty />
        <CommandList>
          <CommandItem value="profile">Profile</CommandItem>
        </CommandList>
      </Command>,
    );
    expect(getByText("Searching...")).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);
  });

  test("passes a function className to every part", () => {
    render(
      <Command className={() => "fn-root"}>
        <CommandInput className={() => "fn-input"} />
        <CommandStatus className={() => "fn-status"} />
        <CommandEmpty className={() => "fn-empty"} />
        <CommandList className={() => "fn-list"}>
          <CommandGroup className={() => "fn-group"}>
            <CommandGroupLabel className={() => "fn-group-label"}>Actions</CommandGroupLabel>
            <CommandItem value="profile" shortcut="mod+p" className={() => "fn-item"}>
              <CommandItemIcon className={() => "fn-item-icon"}>*</CommandItemIcon>
              <CommandItemText className={() => "fn-item-text"}>Profile</CommandItemText>
              <CommandShortcut className={() => "fn-shortcut"} />
            </CommandItem>
          </CommandGroup>
          <CommandSeparator className={() => "fn-separator"} />
          <CommandItem value="billing">Billing</CommandItem>
        </CommandList>
      </Command>,
    );

    const parts = [
      "root", "input", "list", "empty", "status", "group", "group-label", "separator", "item",
      "item-text", "item-icon", "shortcut",
    ];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("counts matches in plain words, and lets one own label cover every count", () => {
    const palette = (labels?: ComponentProps<typeof Command>["labels"]) => (
      <Command labels={labels}>
        <CommandInput />
        <CommandStatus data-testid="status" />
        <CommandList>
          <CommandItem value="profile">Profile</CommandItem>
          <CommandItem value="billing">Billing</CommandItem>
        </CommandList>
      </Command>
    );
    const { getByRole, getByTestId, rerender } = render(palette());
    const countsFor = () =>
      ["", "profile", "zzzz"].map((query) => {
        fireEvent.change(getByRole("combobox"), { target: { value: query } });
        return getByTestId("status").textContent;
      });

    expect(countsFor()).toEqual(["2 results", "1 result", "No results"]);

    rerender(palette({ resultsCount: "{count} Treffer" }));
    expect(countsFor()).toEqual(["2 Treffer", "1 Treffer", "0 Treffer"]);

    rerender(palette({ resultsCount: "{count} resultados", oneResult: "1 resultado" }));
    expect(countsFor()).toEqual(["2 resultados", "1 resultado", "0 resultados"]);
  });
});
