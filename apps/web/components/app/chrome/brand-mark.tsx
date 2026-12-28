import { cn } from "@/lib/utils";

/**
 * The typographic wordmark set in Geist: "Fader" fading smoothly from full
 * foreground ink to muted across its letters, paired with lighter "UI".
 * Size it with a font size. The parent link carries the accessible name.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex items-baseline gap-[0.26em] whitespace-nowrap font-sans leading-none tracking-[-0.035em]",
        className,
      )}
    >
      <span className="bg-[linear-gradient(90deg,var(--foreground)_22%,color-mix(in_oklab,var(--foreground)_38%,transparent))] bg-clip-text font-semibold text-transparent forced-colors:text-[CanvasText]">
        Fader
      </span>{" "}
      <span className="font-normal tracking-[-0.02em] text-muted-foreground">UI</span>
    </span>
  );
}
