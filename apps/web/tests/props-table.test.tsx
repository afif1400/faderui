import { afterEach, describe, expect, test } from "bun:test";
import path from "node:path";
import { cleanup, render } from "@testing-library/react";
import { PropsSheet } from "@/components/app/docs/props-sheet";
import {
  type ComponentPropsDoc,
  createDocsProgram,
  getComponentProps,
  getReferencedTypes,
  readComponentProps,
} from "@/lib/props-extractor";
import { allComponents } from "@/lib/registry";
import { withIntl } from "./intl";

afterEach(cleanup);

function part(docs: ComponentPropsDoc[], name: string) {
  const doc = docs.find((each) => each.displayName === name);
  if (!doc) throw new Error(`No docs for ${name}`);
  return (prop: string) => doc.props.find((each) => each.name === prop);
}

describe("doc comments in the props table", () => {
  const fixture = path.resolve("tests/fixtures/props-table.fixture.tsx");
  const prop = part(readComponentProps(createDocsProgram([fixture]), fixture), "Panel");

  test("a tag becomes the default, and the code default wins over it", () => {
    expect(prop("sideOffset")?.defaultValue).toBe("8");
    expect(prop("align")?.defaultValue).toBe("start");
    expect(prop("collisionPadding")?.defaultValue).toBe("8");
    expect(prop("keyboard")?.defaultValue).toBe('"numeric" for digits, text otherwise');
  });

  test("tags and links leave no raw text in the description", () => {
    expect(prop("keyboard")?.description).toBe("Keyboard to show, see the spec.");
  });

  test("a comment in the repo replaces the inherited one, and a lone tag keeps it", () => {
    expect(prop("sideOffset")?.description).toBe("Gap between the trigger and the panel.");
    expect(prop("align")?.description).toContain("lines up with the trigger");
  });

  test("an @internal prop has no row and a required one is marked", () => {
    expect(prop("parent")).toBeUndefined();
    expect(prop("name")?.required).toBe(true);
  });
});

describe("rows of the catalog's components", () => {
  test("generic roots keep the props whose comments UI SDK's build lost", () => {
    const accordion = part(getComponentProps("components/ui/accordion.tsx"), "Accordion");
    for (const name of ["value", "defaultValue", "onValueChange", "multiple", "collapsible", "disabled", "controller", "style", "render", "children"]) {
      expect(accordion(name)?.description).toBeTruthy();
    }
    expect(accordion("collapsible")?.defaultValue).toBe("true");

    const tabs = part(getComponentProps("components/ui/tabs.tsx"), "Tabs");
    for (const name of ["value", "defaultValue", "onValueChange", "orientation", "activation", "loop", "controller", "children"]) {
      expect(tabs(name)?.description).toBeTruthy();
    }
  });

  test("required props are kept, and raw HTML attributes stay out", () => {
    const calendar = getComponentProps("components/ui/calendar.tsx");
    expect(part(calendar, "CalendarDay")("value")?.required).toBe(true);
    expect(part(calendar, "CalendarWeekday")("index")?.required).toBe(true);
    const separator = part(getComponentProps("components/ui/separator.tsx"), "Separator");
    expect(separator("render")).toBeDefined();
    for (const name of ["title", "tabIndex", "onClick", "aria-label", "slot"]) expect(separator(name)).toBeUndefined();
  });

  test("a native disabled has a row", () => {
    const like = part(getComponentProps("components/micro/like-button.tsx"), "LikeButton");
    expect(like("disabled")).toMatchObject({ defaultValue: "false", required: false });
  });

  test("a part never takes the text of a sibling", () => {
    const dialog = getComponentProps("components/ui/dialog.tsx");
    expect(part(dialog, "DialogTrigger")("disabled")?.description).toContain("opening the dialog");
    expect(part(dialog, "DialogClose")("disabled")?.description).not.toContain("opening the dialog");
  });

  test("named unions list their values and generic items their default shape", () => {
    const area = part(getComponentProps("components/ui/scroll-area.tsx"), "ScrollArea");
    for (const value of ["boolean", '"vertical"', '"horizontal"', '"both"']) expect(area("fade")?.type).toContain(value);
    const item = getReferencedTypes("components/ui/sortable-list.tsx").find((type) => type.name === "SortableListItemData");
    expect(item?.fields.map((field) => field.name)).toEqual(["id", "label", "description", "meta"]);
  });

  test("no row anywhere shows a doc tag or a type TypeScript cut off", () => {
    const bad: string[] = [];
    for (const component of allComponents()) {
      if (component.file.startsWith("lib/sounds/")) continue;
      for (const doc of getComponentProps(component.file)) {
        for (const row of doc.props) {
          if (/(^|\s)@[a-z]+|\{@/i.test(row.description) || /\.\.\. \d+ more/.test(row.type)) {
            bad.push(`${doc.displayName}.${row.name}`);
          }
        }
      }
    }
    expect(bad).toEqual([]);
    // It type-checks every file in the catalog, 3 to 6 seconds on CI, so the usual 5 is too tight.
  }, 30_000);
});

test("a long type is cut to a few lines and still holds its full text", () => {
  const type = `Partial<{ ${Array.from({ length: 20 }, (_, index) => `label${index}: string;`).join(" ")} }>`;
  const prop = { required: false, fallback: null, text: "Labels." };
  const props = [{ ...prop, name: "labels", type }, { ...prop, name: "size", type: "string" }];
  const { container } = render(withIntl(<PropsSheet id="props" view={{ own: { name: "Demo", props, usual: [] }, parts: [] }} />));
  expect(container.querySelectorAll("details")).toHaveLength(1);
  expect(container.querySelector("summary code")?.textContent).toBe(type);
});
