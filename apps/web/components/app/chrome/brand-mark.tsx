import { cn } from "@/lib/utils";

/**
 * The wordmark, set in type: "Fader" in wide Anybody, fading from full ink
 * to about 30% across its letters, then "UI" lighter and narrower. Size it
 * with a font size. The parent link carries the accessible name.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex items-baseline gap-[0.32em] whitespace-nowrap font-display leading-none tracking-[-0.01em]",
        className,
      )}
    >
      <span className="bg-[linear-gradient(90deg,var(--foreground)_35%,color-mix(in_oklab,var(--foreground)_30%,transparent))] bg-clip-text text-transparent [font-variation-settings:'wdth'_132,'wght'_820] forced-colors:text-[CanvasText]">
        Fader
      </span>
      <span className="text-muted-foreground [font-variation-settings:'wdth'_100,'wght'_520]">UI</span>
    </span>
  );
}
