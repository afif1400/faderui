import { useTranslations } from "use-intl";
import { useFaqItems } from "@/components/app/landing/faq";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { SECTION_GAP, WRAP } from "./section-heading";

/** The home FAQ: the heading beside the questions, kept in view while a long answer scrolls past. */
export function FaqList({ className }: { className?: string }) {
  const t = useTranslations("Landing.faq");
  const items = useFaqItems();
  return (
    <section
      aria-labelledby="faq-heading"
      className={cn(
        WRAP,
        SECTION_GAP,
        "grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:gap-14",
        className,
      )}
    >
      <h2
        id="faq-heading"
        className="text-balance font-display text-[clamp(2rem,3.4vw,3rem)] leading-[1.02] tracking-[-0.02em] [font-variation-settings:'wdth'_104,'wght'_740] md:sticky md:top-24"
      >
        {t("title")}
      </h2>
      <Accordion className="w-full">
        {items.map((item) => (
          <AccordionItem key={item.id} value={item.id}>
            <AccordionHeader>
              <AccordionTrigger>{item.title}</AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel>{item.description}</AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
