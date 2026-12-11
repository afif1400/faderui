"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * A first visit follows the system: dark, the main theme, unless the system
 * asks for light. A choice in the theme menu is kept from then on.
 */
export function ThemeProvider(props: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider attribute="class" defaultTheme="system" enableSystem enableColorScheme={false} {...props} />;
}
