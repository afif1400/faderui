import { PressLink, type PressLinkProps } from "@/components/app/press-link";
import { CHIP, KEY } from "@/lib/material";
import { cn } from "@/lib/utils";

type LandingButtonVariant = "primary" | "outline" | "ghost";

const VARIANTS: Record<LandingButtonVariant, string> = {
  primary: `bg-foreground text-background hover:bg-foreground/88 ${KEY}`,
  outline: `text-foreground hover:bg-surface-2 ${CHIP} border-border-strong`,
  ghost: "text-muted-foreground hover:text-foreground",
};

/**
 * A site CTA pill on the shared 32 / 36 / 44 px control scale (md default),
 * with the library Button's press spring.
 */
export function LandingButton({
  variant = "primary",
  className,
  ...props
}: PressLinkProps & { variant?: LandingButtonVariant }) {
  return (
    <PressLink
      className={cn(
        "inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&_svg]:size-4",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
