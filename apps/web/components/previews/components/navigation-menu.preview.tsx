"use client";

import { ArrowUpRight, BookOpen, Layers, Sparkles } from "lucide-react";
import { useState } from "react";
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

const GUIDES = [
  {
    href: "#motion-language",
    title: "Motion language",
    description: "Spring tokens, optical durations, and reduced-motion rules.",
  },
  {
    href: "#agent-operability",
    title: "Agent operability",
    description: "Deterministic UI SDK controls wired for snapshot and act.",
  },
  {
    href: "#sound-system",
    title: "Tactile audio",
    description: "Zero-dependency Web Audio micro-sounds with opt-in props.",
  },
];

const PRIMITIVES = [
  { href: "#menu", title: "Menu", icon: Layers },
  { href: "#command", title: "Command", icon: Sparkles },
  { href: "#docs", title: "Documentation", icon: BookOpen },
  { href: "#changelog", title: "Changelog", icon: ArrowUpRight, mirror: true },
];

export function NavigationMenuPreview() {
  const [current, setCurrent] = useState("#motion-language");

  const handleNavigate = (href: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setCurrent(href);
  };

  return (
    <NavigationMenu aria-label="Main navigation">
      <NavigationMenuList>
        <NavigationMenuItem value="guides">
          <NavigationMenuTrigger>Guides</NavigationMenuTrigger>
          <NavigationMenuContent className="w-[22rem]">
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {GUIDES.map((item) => (
                <li key={item.href}>
                  <NavigationMenuLink
                    href={item.href}
                    current={current === item.href}
                    onClick={handleNavigate(item.href)}
                    className="flex-col items-start gap-0.5"
                  >
                    <span className="font-medium text-foreground">{item.title}</span>
                    <span className="text-xs text-muted-foreground">{item.description}</span>
                  </NavigationMenuLink>
                </li>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>

        <NavigationMenuItem value="explore">
          <NavigationMenuTrigger>Explore</NavigationMenuTrigger>
          <NavigationMenuContent className="w-60">
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
              {PRIMITIVES.map((item) => (
                <li key={item.href}>
                  <NavigationMenuLink
                    href={item.href}
                    current={current === item.href}
                    onClick={handleNavigate(item.href)}
                  >
                    <NavigationMenuLinkIcon mirror={item.mirror}>
                      <item.icon />
                    </NavigationMenuLinkIcon>
                    <span>{item.title}</span>
                  </NavigationMenuLink>
                </li>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuLink
            href="#pricing"
            current={current === "#pricing"}
            onClick={handleNavigate("#pricing")}
          >
            Pricing
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
      <NavigationMenuIndicator followHover />
      <NavigationMenuViewport />
    </NavigationMenu>
  );
}
