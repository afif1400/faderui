import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuLinkIcon,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "@/components/ui/navigation-menu";

afterEach(cleanup);

describe("NavigationMenu", () => {
  test("passes axe while open, switches panels, dismisses on Escape, and works via UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole, queryByRole } = render(
      <NavigationMenu aria-label="Main" openOnHover={false}>
        <NavigationMenuList>
          <NavigationMenuItem value="guides">
            <NavigationMenuTrigger>Guides</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#intro" current>
                Introduction
              </NavigationMenuLink>
              <NavigationMenuLink href="#tokens">Tokens</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem value="components">
            <NavigationMenuTrigger>Components</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#menu">Menu</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem value="soon">
            <NavigationMenuTrigger disabled>Enterprise</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#enterprise">Plans</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href="#docs">Docs</NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
        <NavigationMenuIndicator />
        <NavigationMenuViewport />
      </NavigationMenu>,
    );

    expect((await axe(container)).violations).toEqual([]);
    expect(queryByRole("link", { name: "Introduction" })).toBeNull();

    const guidesBtn = getByRole("button", { name: "Guides" });
    const componentsBtn = getByRole("button", { name: "Components" });

    // ArrowRight navigates between top-level triggers
    act(() => {
      guidesBtn.focus();
    });
    fireEvent.keyDown(guidesBtn, { key: "ArrowRight" });
    expect(document.activeElement).toBe(componentsBtn);

    // Click opens Guides panel
    fireEvent.click(guidesBtn);
    const introLink = getByRole("link", { name: "Introduction" });
    expect(introLink.getAttribute("aria-current")).toBe("page");
    expect((await axe(container)).violations).toEqual([]);

    // Escape closes panel
    fireEvent.keyDown(guidesBtn, { key: "Escape" });
    expect(queryByRole("link", { name: "Introduction" })).toBeNull();

    // Agent snapshot & act
    const snap = agent.snapshot();
    const navEntry = snap.find((item) => item.component === "navigation-menu");
    if (!navEntry) throw new Error("Expected navigation-menu in agent snapshot");

    const openRes = await act(() =>
      agent.act({ steps: [{ ref: navEntry.ref, action: "setValue", args: ["components"] }] }),
    );
    expect(openRes.ok).toBe(true);
    expect(getByRole("link", { name: "Menu" })).toBeTruthy();

    const closeRes = await act(() =>
      agent.act({ steps: [{ ref: navEntry.ref, action: "close" }] }),
    );
    expect(closeRes.ok).toBe(true);
    expect(queryByRole("link", { name: "Menu" })).toBeNull();
  });

  test("takes className as a function of the state on every part", () => {
    render(
      <NavigationMenu aria-label="Site" defaultValue="guides" className={() => "fn-root"}>
        <NavigationMenuList className={() => "fn-list"}>
          <NavigationMenuItem value="guides" className={() => "fn-item"}>
            <NavigationMenuTrigger className={(state) => `fn-trigger-${state.open}`}>
              Guides
            </NavigationMenuTrigger>
            <NavigationMenuContent className={() => "fn-content"}>
              <NavigationMenuLink href="#motion" className={() => "fn-link"}>
                <NavigationMenuLinkIcon className={() => "fn-icon"}>*</NavigationMenuLinkIcon>
                Motion
              </NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuIndicator className={() => "fn-indicator"} />
        </NavigationMenuList>
        <NavigationMenuViewport className={() => "fn-viewport"} />
      </NavigationMenu>,
    );

    const parts = ["root", "list", "item", "trigger-true", "content", "link", "icon", "indicator", "viewport"];
    expect(parts.filter((part) => !document.querySelector(`.fn-${part}`))).toEqual([]);
  });
});
