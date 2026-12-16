import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { type ComponentProps, type ReactNode, useState } from "react";
import { Breadcrumb, type BreadcrumbNavigateDetails } from "@/components/ui/breadcrumb";

afterEach(cleanup);

const NAMES = ["Home", "Projects", "Atlas", "Design", "Motion"];
const trail = (names: string[]) =>
  names.map((label, index) => ({ label, href: `#/${names.slice(1, index + 1).join("/")}` }));

/** A trail whose app moves by itself, the way a file browser does. */
function Folders({ asked }: { asked?: string[] }) {
  const [names, setNames] = useState(NAMES);
  return (
    <Breadcrumb
      items={trail(names)}
      onNavigate={(item, details) => {
        asked?.push(`${item.label} ${details.reason}`);
        details.cancel();
        setNames(names.slice(0, names.indexOf(item.label) + 1));
      }}
    />
  );
}

/** What a person sees in the trail, without the menu's hidden links. */
const shown = (root: HTMLElement) =>
  [...root.querySelectorAll("ol > li")]
    .map((li) => li.querySelector("button")?.textContent ?? li.textContent)
    .map((text) => text || "…");

const currentPage = (root: HTMLElement) => root.querySelector("li:not([inert]) [aria-current=page]")?.textContent;

describe("Breadcrumb", () => {
  test("is a named nav landmark with an ordered list, links and one current page", async () => {
    const { container, getByRole, getAllByRole } = render(<Breadcrumb items={trail(NAMES.slice(0, 3))} />);
    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("navigation", { name: "Breadcrumb" }).querySelector("ol")).not.toBeNull();
    expect(getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Home", "#/"],
      ["Projects", "#/Projects"],
    ]);
    expect(container.querySelectorAll("[aria-current=page]").length).toBe(1);
    expect(currentPage(container)).toBe("Atlas");
  });

  test("a long trail folds its middle into a menu a keyboard can use", async () => {
    const asked: string[] = [];
    const { container, getByRole, findByRole } = render(<Folders asked={asked} />);
    expect(shown(container)).toEqual(["Home", "…", "Design", "Motion"]);
    expect((await axe(container)).violations).toEqual([]);

    const more = getByRole("button", { name: "Show hidden pages" });
    more.focus();
    fireEvent.keyDown(more, { key: "Enter" });
    fireEvent.click(more);
    const projects = await findByRole("menuitem", { name: "Projects" });
    expect(projects.tagName).toBe("A");
    expect(projects.getAttribute("href")).toBe("#/Projects");
    expect((await axe(getByRole("menu"))).violations).toEqual([]);

    fireEvent.click(projects);
    await waitFor(() => expect(currentPage(container)).toBe("Projects"));
    expect(asked).toEqual(["Projects item-press"]);
    await waitFor(() => expect(shown(container)).toEqual(["Home", "Projects"]));
  });

  test("focus stays in the trail when the pressed link becomes the current page", async () => {
    const { container, getByRole } = render(<Folders />);
    const design = getByRole("link", { name: "Design" });
    design.focus();
    fireEvent.click(design);
    expect(currentPage(container)).toBe("Design");
    expect(document.activeElement?.getAttribute("aria-current")).toBe("page");
    expect(document.activeElement?.textContent).toBe("Design");
  });

  test("a click that asks for a new tab is left to the browser", () => {
    const asked: string[] = [];
    const { container, getByRole } = render(<Folders asked={asked} />);
    fireEvent.click(getByRole("link", { name: "Home" }), { metaKey: true });
    expect(asked).toEqual([]);
    expect(currentPage(container)).toBe("Motion");
  });

  test("an agent reads the whole path and goes to a page inside the closed menu", async () => {
    const agent = createAgent();
    const asked: string[] = [];
    const { container } = render(<Folders asked={asked} />);
    const entry = () => agent.snapshot().find((item) => item.component === "breadcrumb");
    expect(entry()).toMatchObject({
      label: "Breadcrumb",
      current: "Motion",
      path: "Home / Projects / Atlas / Design / Motion",
      actions: ["go"],
    });
    expect(entry()?.items).toHaveLength(5);

    const here = await act(() => agent.act({ steps: [{ ref: "Breadcrumb", action: "go", args: ["Motion"] }] }));
    expect(here.error?.message).toContain("is the current page");
    const nowhere = await act(() => agent.act({ steps: [{ ref: "Breadcrumb", action: "go", args: ["Beacon"] }] }));
    expect(nowhere.ok).toBe(false);
    expect(nowhere.error?.message).toContain("Projects");
    expect(currentPage(container)).toBe("Motion");

    const gone = await act(() => agent.act({ steps: [{ ref: "Breadcrumb", action: "go", args: ["Atlas"] }] }));
    expect(gone.ok).toBe(true);
    expect(asked).toEqual(["Atlas imperative"]);
    expect(currentPage(container)).toBe("Atlas");
    expect(entry()).toMatchObject({ current: "Atlas", path: "Home / Projects / Atlas" });
  });

  test("an agent is offered go only while there is a page to go to", async () => {
    const agent = createAgent();
    const entries = () => agent.snapshot().filter((item) => item.component === "breadcrumb" && !item.offPage);
    const { container, rerender } = render(<Breadcrumb items={trail(["Home"])} />);
    const nav = container.querySelector("nav");
    expect(entries()).toHaveLength(1);
    expect(entries()[0]).toMatchObject({ label: "Breadcrumb", current: "Home", path: "Home", actions: [] });

    rerender(<Breadcrumb items={[{ label: "Home" }, { label: "Projects" }]} />);
    expect(entries()).toHaveLength(1);
    expect(entries()[0]).toMatchObject({ path: "Home / Projects", actions: [] });
    expect(entries()[0]?.items?.map((item) => item.label)).toEqual(["Home", "Projects"]);

    rerender(<Breadcrumb items={trail(["Home", "Projects"])} />);
    expect(entries()).toHaveLength(1);
    expect(entries()[0]).toMatchObject({ current: "Projects", actions: ["go"] });
    expect(container.querySelector("nav")).toBe(nav);
  });

  test("an agent's step to the first page succeeds, though nothing is left to go to", async () => {
    const agent = createAgent();
    const { container } = render(<Folders />);
    const gone = await act(() => agent.act({ steps: [{ ref: "Breadcrumb", action: "go", args: ["Home"] }] }));
    expect(gone.ok).toBe(true);
    expect(currentPage(container)).toBe("Home");
    const entry = agent.snapshot().find((item) => item.component === "breadcrumb" && !item.offPage);
    expect(entry).toMatchObject({ current: "Home", actions: [] });
  });

  test("separator draws a chevron by default, its own sign, or with null nothing", () => {
    const signs = (separator?: ReactNode) => {
      const { container } = render(<Breadcrumb items={trail(["Home", "Projects"])} separator={separator} />);
      const sign = container.querySelector("li:last-child > [aria-hidden=true]");
      const found = { svg: Boolean(sign?.querySelector("svg")), text: sign?.textContent };
      cleanup();
      return found;
    };
    expect(signs()).toEqual({ svg: true, text: "" });
    expect(signs("/")).toEqual({ svg: false, text: "/" });
    expect(signs(null)).toEqual({ svg: false, text: "" });
  });

  test("an agent follows the app's own link, and is refused where a crumb has none", async () => {
    const agent = createAgent();
    const followed: string[] = [];
    const details: BreadcrumbNavigateDetails[] = [];
    const RouterLink = ({ to, onClick, ...props }: ComponentProps<"a"> & { to?: string }) => (
      <a
        {...props}
        href={to}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          followed.push(to ?? "");
        }}
      />
    );
    const items = [{ label: "Store", href: "/store" }, { label: "Season" }, { label: "Lamp" }];
    const { getByRole } = render(
      <Breadcrumb
        items={items}
        renderLink={(item) => <RouterLink to={item.href} />}
        onNavigate={(_item, change) => details.push(change)}
      />,
    );
    const refused = await act(() => agent.act({ steps: [{ ref: "Breadcrumb", action: "go", args: ["Season"] }] }));
    expect(refused.error?.message).toContain("has no page to go to");
    expect(followed).toEqual([]);

    const gone = await act(() => agent.act({ steps: [{ ref: "Breadcrumb", action: "go", args: ["Store"] }] }));
    expect(gone.ok).toBe(true);
    expect(followed).toEqual(["/store"]);
    // The link's own click is not told to the app a second time.
    expect(details.map((change) => change.source)).toEqual(["agent"]);

    fireEvent.click(getByRole("link", { name: "Store" }));
    expect(followed).toEqual(["/store", "/store"]);
  });
});
