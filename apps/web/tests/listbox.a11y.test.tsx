import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Listbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxItemIndicator,
  ListboxSeparator,
} from "@/components/ui/listbox";

afterEach(cleanup);

describe("Listbox", () => {
  test("passes axe, navigates with keyboard, toggles multi-select, and supports UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Field>
          <FieldLabel>Alert channels</FieldLabel>
          <Listbox multiple defaultValue={["mentions"]}>
            <ListboxGroup>
              <ListboxGroupLabel>Activity</ListboxGroupLabel>
              <ListboxItem value="mentions">
                Mentions
                <ListboxItemIndicator />
              </ListboxItem>
              <ListboxItem value="digest">
                Daily digest
                <ListboxItemIndicator />
              </ListboxItem>
            </ListboxGroup>
            <ListboxSeparator />
            <ListboxGroup>
              <ListboxGroupLabel>System</ListboxGroupLabel>
              <ListboxItem value="security">
                Security alerts
                <ListboxItemIndicator />
              </ListboxItem>
              <ListboxItem value="billing" disabled>
                Billing
                <ListboxItemIndicator />
              </ListboxItem>
            </ListboxGroup>
          </Listbox>
        </Field>

        <Listbox aria-label="Locked presets" defaultValue="press" disabled>
          <ListboxItem value="press">Press</ListboxItem>
          <ListboxItem value="glide">Glide</ListboxItem>
        </Listbox>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const mentions = getByRole("option", { name: "Mentions" });
    const digest = getByRole("option", { name: "Daily digest" });
    const security = getByRole("option", { name: "Security alerts" });

    expect(mentions.getAttribute("aria-selected")).toBe("true");
    act(() => {
      mentions.focus();
    });
    expect(document.activeElement).toBe(mentions);

    fireEvent.keyDown(mentions, { key: "ArrowDown" });
    expect(document.activeElement).toBe(digest);
    fireEvent.keyDown(digest, { key: " " });
    expect(digest.getAttribute("aria-selected")).toBe("true");

    const snap = agent.snapshot();
    const listEntry = snap.find(
      (item) => item.component === "listbox" && item.label === "Alert channels",
    );
    if (!listEntry) throw new Error("Expected Alert channels listbox in agent snapshot");

    const selectRes = await act(() =>
      agent.act({
        steps: [{ ref: listEntry.ref, action: "setValue", args: [["security"]] }],
      }),
    );
    expect(selectRes.ok).toBe(true);
    expect(security.getAttribute("aria-selected")).toBe("true");
    expect(mentions.getAttribute("aria-selected")).toBe("false");

    const allRes = await act(() =>
      agent.act({ steps: [{ ref: listEntry.ref, action: "selectAll", args: [] }] }),
    );
    expect(allRes.ok).toBe(true);
    expect(mentions.getAttribute("aria-selected")).toBe("true");
    expect(digest.getAttribute("aria-selected")).toBe("true");

    const clearRes = await act(() =>
      agent.act({ steps: [{ ref: listEntry.ref, action: "clear", args: [] }] }),
    );
    expect(clearRes.ok).toBe(true);
    expect(security.getAttribute("aria-selected")).toBe("false");

    const lockedEntry = snap.find(
      (item) => item.component === "listbox" && item.label === "Locked presets",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked presets", action: "setValue", args: ["glide"] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });
});
