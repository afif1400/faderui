import { defineCatalogItem } from "@/lib/catalog/types";

export const avatarMeta = defineCatalogItem({
  category: "components",
  entry: {
    slug: "avatar",
    name: "Avatar",
    description:
      "Accessible user and team avatar built on UI SDK with native image loading, initials or icon fallbacks, size presets, and AvatarGroup stacking.",
    file: "components/ui/avatar.tsx",
    badge: "new",
    launchedAt: "2026-12-10",
    keywords: ["avatar", "avatar group", "profile image", "user initials", "ui sdk avatar"],
  },
  summary: "Image avatar with graceful initials or icon fallback and grouped stacking.",
  seo: {
    title: "Avatar",
    description:
      "Accessible React Avatar built on @ui-sdk/react with native image loading, initials or icon fallbacks, sm/md/lg presets, and AvatarGroup.",
  },
  about: {
    overview:
      "Wraps @ui-sdk/react/avatar with sm, md, and lg size presets, circle or rounded geometry, a default icon fallback, and AvatarGroup stacking with ring separation.",
    useWhen: [
      "Displaying user or team identities in comments, member rosters, headers, and account menus.",
      "Showing an overlapping group of collaborators with clean fallback initials when images fail or load slowly.",
    ],
    accessibility:
      "Renders a real img element that starts fetching before hydration, swaps seamlessly from fallback once loaded, and preserves accessible names via alt text or screen-reader fallback spans.",
    faq: [
      {
        question: "How do I prevent flashing initials on fast image loads?",
        answer:
          "Pass delay={300} on AvatarFallback so initials wait briefly before appearing while the browser resolves the image.",
      },
      {
        question: "How does AvatarGroup size its children?",
        answer:
          "AvatarGroup shares its size prop through React context, so child Avatar components inherit the group size unless overridden.",
      },
    ],
  },
  dates: { publishedAt: "2026-12-10", updatedAt: "2026-12-10" },
});
