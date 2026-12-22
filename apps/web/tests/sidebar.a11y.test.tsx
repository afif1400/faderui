import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { Sidebar, type SidebarProps, type SidebarSection } from "@/components/ui/sidebar";

afterEach(cleanup);

const SECTIONS: SidebarSection[] = [
  {
    id: "you",
    items: [
      { id: "inbox", label: "Inbox", href: "/inbox", count: 12 },
      { id: "activity", label: "Activity", href: "/activity" },
    ],
  },
  {
    id: "workspace",
    title: "Workspace",
    items: [
      {
        id: "projects",
        label: "Projects",
        items: [
          { id: "atlas", label: "Atlas", href: "/projects/atlas" },
          { id: "beacon", label: "Beacon", href: "/projects/beacon" },
        ],
      },
      { id: "billing", label: "Billing", href: "/billing", disabled: true },
    ],
  },
];

/** A stand-in for an app's router: links change the path, and the path picks the active item. */
function App(props: Partial<SidebarProps>) {
  const [path, setPath] = useState("/inbox");
  const ids: Record<string, string> = {
    "/inbox": "inbox",
    "/activity": "activity",
    "/projects/atlas": "atlas",
    "/projects/beacon": "beacon",
  };
  return (
    <Sidebar
      label="Workspace navigation"
      sections={SECTIONS}
      value={ids[path] ?? null}
      shortcut="alt+b"
      renderLink={({ item, href, onClick, ...link }) => (
        <a
          {...link}
          href={href}
          onClick={(event) => {
            onClick?.(event);
            if (event.defaultPrevented) return;
            event.preventDefault();
            setPath(item.href ?? path);
          }}
        />
      )}
      {...props}
    >
      <h1>{path}</h1>
    </Sidebar>
  );
}

const nav = (getByRole: (role: string, options?: object) => HTMLElement) =>
  getByRole("navigation", { name: "Workspace navigation" });
const current = (root: HTMLElement) => root.querySelector('[aria-current="page"]')?.getAttribute("href");

/** Lets React render outside act(), while the bridge waits for the sidebar to change. */
async function live(run: () => Promise<void>) {
  const scope = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  scope.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    await run();
  } finally {
    scope.IS_REACT_ACT_ENVIRONMENT = true;
  }
}

/** Answers the sidebar's small-screen query as matching, so it renders as a drawer. */
async function onSmallScreen(run: () => Promise<void>) {
  const original = window.matchMedia;
  window.matchMedia = (query: string) =>
    query.includes("max-width")
      ? ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList)
      : original(query);
  try {
    await run();
  } finally {
    window.matchMedia = original;
  }
}

describe("Sidebar", () => {
  test("passes axe; links go through the render prop; groups open; a disabled item does nothing", async () => {
    const { container, getByRole, getByText } = render(<App />);
    const root = nav(getByRole);
    expect(current(root)).toBe("/inbox");
    expect((await axe(container)).violations).toEqual([]);
    // The count is a word of its own.
    getByRole("link", { name: /^Inbox\s?, 12$/ });

    const projects = getByRole("button", { name: "Projects" });
    expect(projects.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(projects);
    expect(projects.getAttribute("aria-expanded")).toBe("true");
    expect((await axe(container)).violations).toEqual([]);

    fireEvent.click(getByRole("link", { name: /Beacon/ }));
    expect(current(root)).toBe("/projects/beacon");
    expect(getByText("/projects/beacon")).toBeTruthy();

    const billing = getByRole("link", { name: /Billing/ });
    expect(billing.getAttribute("aria-disabled")).toBe("true");
    // The click is stopped before the router sees it, so the page stays.
    expect(fireEvent.click(billing)).toBe(false);
    expect(current(root)).toBe("/projects/beacon");
  });

  test("collapses to a rail by its button and by its shortcut, which can be turned off", async () => {
    const { getByRole, rerender } = render(<App />);
    const root = nav(getByRole);
    fireEvent.click(getByRole("button", { name: "Collapse sidebar" }));
    expect(root.getAttribute("data-layout")).toBe("rail");
    expect(root.style.width).toBe("52px");
    // The tooltip that names the button in the rail catches up on the next tick.
    const expand = await waitFor(() => getByRole("button", { name: "Expand sidebar" }));
    expect(expand.getAttribute("aria-keyshortcuts")).toBe("Alt+B");

    act(() => {
      fireEvent.keyDown(document.body, { key: "b", code: "KeyB", altKey: true });
    });
    expect(root.getAttribute("data-layout")).toBe("full");

    rerender(<App shortcut={false} />);
    act(() => {
      fireEvent.keyDown(document.body, { key: "b", code: "KeyB", altKey: true });
    });
    expect(root.getAttribute("data-layout")).toBe("full");
    await waitFor(() => expect(getByRole("button", { name: "Collapse sidebar" }).hasAttribute("aria-keyshortcuts")).toBe(false));
  });

  test("a refused change keeps the active item and stops the link", () => {
    const { getByRole } = render(<App onValueChange={(_, details) => details.cancel()} />);
    const root = nav(getByRole);
    expect(fireEvent.click(getByRole("link", { name: "Activity" }))).toBe(false);
    expect(current(root)).toBe("/inbox");
  });

  test("an agent reads the sections, goes to items, and collapses it", () =>
    live(async () => {
      const agent = createAgent();
      const { getByRole } = render(<App />);
      const root = nav(getByRole);
      const read = () => agent.snapshot().find((item) => item.component === "sidebar" && !item.offPage);

      expect(read() as unknown).toEqual({
        ref: expect.any(String),
        component: "sidebar",
        label: "Workspace navigation",
        value: "inbox",
        active: "Inbox",
        collapsed: false,
        layout: "full",
        open: false,
        sections: [
          { items: [{ label: "Inbox", count: 12 }, { label: "Activity" }] },
          {
            title: "Workspace",
            items: [
              { label: "Projects", expanded: false, items: [{ label: "Atlas" }, { label: "Beacon" }] },
              { label: "Billing", disabled: true },
            ],
          },
        ],
        actions: ["setCollapsed", "setOpen", "go", "press"],
      });

      // A nested item in a closed group: the group opens and its real link is pressed.
      const went = await agent.act({ steps: [{ ref: "Workspace navigation", action: "go", args: ["Beacon"] }] });
      expect(went.ok).toBe(true);
      await waitFor(() => expect(current(root)).toBe("/projects/beacon"));
      expect(getByRole("button", { name: "Projects" }).getAttribute("aria-expanded")).toBe("true");
      await waitFor(() => expect(read()).toMatchObject({ value: "beacon", active: "Beacon" }));

      for (const target of ["Projects", "Billing", "Pricing"]) {
        const refused = await agent.act({ steps: [{ ref: "Workspace navigation", action: "go", args: [target] }] });
        expect(refused.ok).toBe(false);
      }
      expect(current(root)).toBe("/projects/beacon");

      const collapsed = await agent.act({ steps: [{ ref: "Workspace navigation", action: "setCollapsed", args: [true] }] });
      expect(collapsed.ok).toBe(true);
      await waitFor(() => expect(root.getAttribute("data-layout")).toBe("rail"));
      const open = await agent.act({ steps: [{ ref: "Workspace navigation", action: "setOpen", args: [true] }] });
      expect(open.ok).toBe(false);
    }));

  test("an agent's go fails when the app keeps the active item", () =>
    live(async () => {
      const agent = createAgent();
      const { getByRole } = render(
        <Sidebar
          label="Held"
          sections={SECTIONS}
          value="inbox"
          renderLink={({ item: _item, href, onClick, ...link }) => (
            <a
              {...link}
              href={href}
              onClick={(event) => {
                onClick?.(event);
                event.preventDefault();
              }}
            />
          )}
        />,
      );
      const result = await agent.act({ steps: [{ ref: "Held", action: "go", args: ["Activity"] }] });
      expect(result.ok).toBe(false);
      expect(JSON.stringify(result)).toContain("did not open");
      expect(current(getByRole("navigation", { name: "Held" }))).toBe("/inbox");
    }));

  test("a go that failed because the drawer stayed shut is not carried out later", () =>
    onSmallScreen(() =>
      live(async () => {
        const agent = createAgent();
        const { getByRole, rerender } = render(<App open={false} />);
        const went = await agent.act({ steps: [{ ref: "Workspace navigation", action: "go", args: ["Activity"] }] });
        expect(went.ok).toBe(false);
        rerender(<App open />);
        await waitFor(() => expect(getByRole("dialog", { name: "Workspace navigation" })).toBeTruthy());
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(getByRole("heading", { name: "/inbox", hidden: true })).toBeTruthy();
      }),
    ));

  test("on a small screen it is a drawer: a menu button opens it and an agent's go uses it", () =>
    onSmallScreen(() =>
      live(async () => {
        const agent = createAgent();
        const { getByRole, queryByRole } = render(<App />);
        const root = nav(getByRole);
        expect(root.getAttribute("data-layout")).toBe("drawer");
        expect(queryByRole("dialog")).toBe(null);

        const collapse = await agent.act({ steps: [{ ref: "Workspace navigation", action: "setCollapsed", args: [true] }] });
        expect(collapse.ok).toBe(false);

        fireEvent.click(getByRole("button", { name: "Open navigation" }));
        await waitFor(() => expect(getByRole("dialog", { name: "Workspace navigation" })).toBeTruthy());
        fireEvent.click(getByRole("link", { name: "Activity" }));
        await waitFor(() => expect(getByRole("heading", { name: "/activity" })).toBeTruthy());
        await waitFor(() => expect(queryByRole("dialog")).toBe(null));

        const went = await agent.act({ steps: [{ ref: "Workspace navigation", action: "go", args: ["Inbox"] }] });
        expect(went.ok).toBe(true);
        await waitFor(() => expect(getByRole("heading", { name: "/inbox" })).toBeTruthy());
      }),
    ));
});
