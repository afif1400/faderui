import { defineCatalogItem } from "@/lib/catalog/types";

export const menuMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "menu",
    name: "Menu",
    description:
      "Animated dropdown and context menu built on UI SDK with submenus, checkboxes, radio groups, shortcuts, and popup spring motion.",
    file: "components/ui/menu.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: [
      "menu",
      "dropdown menu",
      "context menu",
      "submenu",
      "ui sdk menu",
    ],
  },
  summary: "Dropdown and context menu with submenus, radios, and popup spring.",
  seo: {
    title: "Menu",
    description:
      "Animated React dropdown and context Menu built on @ui-sdk/react with submenus, checkboxes, radio groups, keyboard shortcuts, and instant Escape.",
  },
  about: {
    overview:
      "Composes @ui-sdk/react/menu with Fader UI's popup spring, staggered row entrance, layer bridge, and opt-in audio. Supports both button triggers and right-click context areas in one primitive.",
    useWhen: [
      "Action menus triggered from buttons, toolbar controls, or overflow icons with optional nested submenus and shortcuts.",
      "Context menus opened by right-click, long-press, or Shift+F10 over cards, rows, or canvas regions.",
    ],
    accessibility:
      "Follows the WAI-ARIA menu button pattern with roving arrow-key navigation, typeahead search, discoverable disabled items, instant keyboard open and Escape dismissal, and focus restoration.",
    faq: [
      {
        question: "Does Menu cover both dropdown menus and context menus?",
        answer:
          "Yes. Use MenuTrigger for a button-triggered dropdown menu or MenuContextTrigger for a right-click and Shift+F10 context menu using the same Menu and MenuContent parts.",
      },
      {
        question: "How do I share one menu across many rows in a list or table?",
        answer:
          "Create a controller with createMenuController and attach it to Menu and each external MenuTrigger or MenuContextTrigger with a row payload.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
  picker: [
    {
      ask: "A dropdown action menu or right-click context menu",
      install: ["menu"],
      avoid: "Use `select` for choosing a form value and `menubar` for desktop menu bars.",
    },
  ],
});
