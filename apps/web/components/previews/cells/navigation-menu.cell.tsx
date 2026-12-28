"use client";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "@/components/ui/navigation-menu";

const MENUS = [
  { name: "Product", links: ["Inbox", "Calendar", "Reports"] },
  { name: "Learn", links: ["Guides", "Examples"] },
];

export function NavigationMenuCell() {
  return (
    <NavigationMenu aria-label="Example menu">
      <NavigationMenuList>
        {MENUS.map((menu) => (
          <NavigationMenuItem key={menu.name} value={menu.name}>
            <NavigationMenuTrigger>{menu.name}</NavigationMenuTrigger>
            <NavigationMenuContent className="w-44">
              {menu.links.map((name) => (
                <NavigationMenuLink key={name} href="#" onClick={(event) => event.preventDefault()}>
                  {name}
                </NavigationMenuLink>
              ))}
            </NavigationMenuContent>
          </NavigationMenuItem>
        ))}
        <NavigationMenuItem>
          <NavigationMenuLink href="#" onClick={(event) => event.preventDefault()}>
            Pricing
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
      <NavigationMenuIndicator followHover />
      <NavigationMenuViewport />
    </NavigationMenu>
  );
}
