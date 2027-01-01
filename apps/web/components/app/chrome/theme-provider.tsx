"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * A first visit follows the system: dark, the main theme, unless the system
 * asks for light. A choice in the theme menu is kept from then on.
 *
 * `patches/next-themes@0.4.6.patch` makes the library read the system's theme
 * on the first render. Without it a saved theme that differs from the system's
 * changes this provider's value right after, and React then empties every part
 * of the page that has not hydrated yet.
 */
export function ThemeProvider(props: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider attribute="class" defaultTheme="system" enableSystem enableColorScheme={false} {...props} />;
}
