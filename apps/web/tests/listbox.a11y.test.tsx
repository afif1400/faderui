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
  ListboxItemIcon,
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

  test("takes className as a function of the state on every part", () => {
    render(
      <Listbox aria-label="Presets" defaultValue="press" className={() => "fn-root"}>
        <ListboxGroup className={() => "fn-group"}>
          <ListboxGroupLabel className={() => "fn-label"}>Motion</ListboxGroupLabel>
          <ListboxItem value="press" className={(state) => `fn-item-${state.selected}`}>
            <ListboxItemIcon className={() => "fn-icon"}>*</ListboxItemIcon>
            Press
            <ListboxItemIndicator className={() => "fn-indicator"} />
          </ListboxItem>
        </ListboxGroup>
        <ListboxSeparator className={() => "fn-separator"} />
      </Listbox>,
    );

    const parts = ["root", "group", "label", "item-true", "icon", "indicator", "separator"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });

  test("draws data items with the same markup as composed parts", () => {
    const { container, rerender } = render(
      <Listbox
        aria-label="Presets"
        defaultValue="glide"
        items={[
          { value: "press", label: "Press" },
          { value: "glide", label: "Glide" },
          { type: "separator" },
          { type: "group", label: "More", items: ["snap", { value: "drift", label: "Drift", disabled: true }] },
        ]}
      />,
    );
    const markup = () => container.innerHTML.replace(/ (id|aria-labelledby)="[^"]*"/g, "");
    const data = markup();
    expect(data).toContain("Drift");

    rerender(
      <Listbox key="composed" aria-label="Presets" defaultValue="glide">
        <ListboxItem value="press">
          Press
          <ListboxItemIndicator />
        </ListboxItem>
        <ListboxItem value="glide">
          Glide
          <ListboxItemIndicator />
        </ListboxItem>
        <ListboxSeparator />
        <ListboxGroup>
          <ListboxGroupLabel>More</ListboxGroupLabel>
          <ListboxItem value="snap">
            snap
            <ListboxItemIndicator />
          </ListboxItem>
          <ListboxItem value="drift" disabled>
            Drift
            <ListboxItemIndicator />
          </ListboxItem>
        </ListboxGroup>
      </Listbox>,
    );
    expect(data).toBe(markup());
  });
});
