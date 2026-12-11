import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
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
});
