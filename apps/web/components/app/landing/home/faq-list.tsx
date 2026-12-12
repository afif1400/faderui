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

/** The home FAQ: sticky left heading with 6 engineering questions in a flush hairline accordion. */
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
        <h2
          id="faq-heading"
          className="text-balance font-sans text-[clamp(1.65rem,2.75vw,2.25rem)] leading-[1.08] font-semibold tracking-[-0.035em] text-foreground"
        >
          {t("title")}
        </h2>
        <p className="mt-2.5 max-w-[30ch] text-[15px] leading-relaxed text-muted-foreground">
          {t("subtitle")}
        </p>
        <Link
          href="/docs/getting-started"
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t("docsLink")}
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
      <Accordion variant="flush" className="w-full border-y border-border">
        {items.map((item) => (
          <AccordionItem key={item.id} value={item.id}>
            <AccordionHeader>
              <AccordionTrigger className="px-1 py-4.5 text-[15px] font-medium hover:bg-transparent hover:text-foreground">
                {item.title}
              </AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel className="px-1 text-[14.5px] leading-relaxed">{item.description}</AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
