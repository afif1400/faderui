import { ArrowRight } from "lucide-react";
import { useTranslations } from "use-intl";
import { useFaqItems } from "@/components/app/landing/faq";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Link } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { SECTION_GAP, WRAP } from "./section-heading";

/** Section 6: sticky editorial heading paired with 6 concise engineering questions. */
export function FaqList({ className }: { className?: string }) {
  const t = useTranslations("Landing.faq");
  const items = useFaqItems();
  return (
    <section
      aria-labelledby="faq-heading"
      className={cn(
        WRAP,
        SECTION_GAP,
        "grid grid-cols-[minmax(0,1fr)] items-start gap-8 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:gap-14",
        className,
      )}
    >
      <div className="md:sticky md:top-24">
        <p className="mb-2.5 font-mono text-[11.5px] font-medium tracking-[0.12em] text-[var(--home-accent-ink)] uppercase">
          {t("eyebrow")}
        </p>
        <h2
          id="faq-heading"
          className="fader-display-ink text-balance font-sans text-[clamp(1.75rem,3vw,2.45rem)] leading-[1.06] font-semibold tracking-[-0.04em]"
        >
          {t("title")}
        </h2>
        <p className="mt-3 max-w-[30ch] text-[15px] leading-relaxed text-muted-foreground">
          {t("subtitle")}
        </p>
        <Link
          href="/docs/getting-started"
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t("docsLink")}
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>

      <Accordion variant="flush" className="w-full border-y border-border/80">
        {items.map((item) => (
          <AccordionItem key={item.id} value={item.id}>
            <AccordionHeader>
              <AccordionTrigger className="px-1 py-5 text-[15.5px] font-medium hover:bg-transparent hover:text-foreground">
                {item.title}
              </AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel className="px-1 text-[14.5px] leading-relaxed text-muted-foreground">
              {item.description}
            </AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
