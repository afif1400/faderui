"use client";

import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion";

export function AccordionCell() {
  return (
    <Accordion defaultValue={["a"]} sound>
      {[
        ["a", "Can I use it at work?", "Yes. It is free, and the code is yours."],
        ["b", "Does it work in dark mode?", "Yes, out of the box."],
        ["c", "Can I turn sounds off?", "Yes, for each part or all at once."],
      ].map(([value, title, body]) => (
        <AccordionItem key={value} value={value}>
          <AccordionHeader>
            <AccordionTrigger>{title}</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>
            <p>{body}</p>
          </AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
