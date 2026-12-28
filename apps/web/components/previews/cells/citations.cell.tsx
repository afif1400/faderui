"use client";

import { CitationMark, type CitationSource, Citations } from "@/components/ui/citations";

const SOURCES: CitationSource[] = [
  { id: "a", title: "HTTP Semantics, safe to repeat", url: "https://www.rfc-editor.org/rfc/rfc9110", quote: "The effect of many identical requests is the same as one." },
  { id: "b", title: "Payment keys", url: "https://docs.example.com/keys", site: "Payments docs", quote: "A retried request is not applied twice." },
];

export function CitationsCell() {
  return (
    <Citations sources={SOURCES}>
      <p className="text-[15px] leading-relaxed">
        A GET is safe to send again
        <CitationMark source="a" />. For a payment, send a key with it so the copy is dropped
        <CitationMark source="b" />.
      </p>
    </Citations>
  );
}
