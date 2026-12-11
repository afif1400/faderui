"use client";

import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion";

const ITEMS = [
  {
    value: "motion",
    title: "How does panel motion stay smooth?",
    body: "Each panel measures its content height into a CSS variable and transitions height and opacity on Fader UI's accordion spring.",
  },
  {
    value: "keyboard",
    title: "What keyboard shortcuts are supported?",
    body: "Tab or Arrow Up/Down moves between triggers, Home and End jump to the ends, and Enter or Space toggles the focused section.",
  },
  {
    value: "reduced-motion",
    title: "How does it handle reduced motion?",
    body: "When prefers-reduced-motion is enabled, height and chevron transitions snap immediately without jarring layout jumps.",
  },
] as const;

export function AccordionPreview() {
  return (
    <div className="w-full max-w-md">
      <Accordion defaultValue={["motion"]} sound>
        {ITEMS.map((item) => (
          <AccordionItem key={item.value} value={item.value}>
            <AccordionHeader>
              <AccordionTrigger>{item.title}</AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel>
              <p>{item.body}</p>
            </AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
