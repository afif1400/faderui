import { defineCatalogItem } from "@/lib/catalog/types";

export const menubarMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "menubar",
    name: "Menubar",
    description:
      "Desktop-style horizontal or vertical menu bar built on UI SDK with roving focus, hover handoff, and nested Menu panels.",
    file: "components/ui/menubar.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["menubar", "menu bar", "application menu", "ui sdk menubar"],
  },
  summary: "Desktop-style menu bar with roving focus and seamless hover handoff.",
  seo: {
    title: "Menubar",
    description:
      "Animated React Menubar built on @ui-sdk/react with one-tab-stop roving focus, hover handoff between menus, submenus, and instant keyboard dismissal.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/menubar and pairs directly with Fader UI's Menu parts. Connects adjacent Menu triggers into a single tab stop so arrow keys and pointer movement switch smoothly between open menus.",
    useWhen: [
      "Application shells, editors, and studio tools with File, Edit, and View command menus across a top bar.",
      "Vertical command sidebars where arrow keys step between menu triggers and open popovers to the side.",
    ],
    accessibility:
      "Implements the WAI-ARIA menubar pattern with one tab stop, Left/Right or Up/Down trigger navigation, hover switching once open, safe pointer corridors, and Escape focus restoration.",
    faq: [
      {
        question: "Do I need special menubar item components inside Menubar?",
        answer:
          "No. Compose standard Menu, MenuTrigger, MenuContent, and MenuItem parts directly inside Menubar; each Menu joins the bar automatically and MenuTrigger adapts its styling.",
      },
      {
        question: "How can a keyboard shortcut jump focus into the Menubar?",
        answer:
          "Create a controller with createMenubarController, pass it to Menubar, and call menubar.focus() from your shortcut handler.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
