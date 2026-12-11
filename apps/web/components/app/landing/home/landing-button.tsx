import { PressLink, type PressLinkProps } from "@/components/app/press-link";
import { cn } from "@/lib/utils";

type LandingButtonVariant = "primary" | "outline" | "ghost";

const VARIANTS: Record<LandingButtonVariant, string> = {
  // Hover mixes toward the text colour, so the label keeps its contrast in both themes.
  primary: "bg-accent text-accent-foreground hover:bg-[color-mix(in_oklab,var(--accent)_88%,var(--foreground))]",
  outline: "border border-border-strong bg-surface-2 text-foreground hover:border-ink-3",
  ghost: "text-muted-foreground hover:text-foreground",
};

/**
 * A site CTA: 44px tall with an 11px radius and the library Button's press
 * spring. Labels never wrap, so a narrow row moves the button, not its text.
 */
export function LandingButton({
  variant = "primary",
  className,
  ...props
}: PressLinkProps & { variant?: LandingButtonVariant }) {
  return (
    <PressLink
      className={cn(
        "inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[11px] px-[18px] text-[15px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&_svg]:size-4",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
