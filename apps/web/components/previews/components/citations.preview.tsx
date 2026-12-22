"use client";

import { ChatMessage } from "@/components/ui/chat-message";
import { CitationMark, type CitationSource, Citations } from "@/components/ui/citations";

const SOURCES: CitationSource[] = [
  {
    id: "rfc9110",
    title: "RFC 9110: HTTP Semantics, section 9.2.2 Idempotent Methods",
    url: "https://www.rfc-editor.org/rfc/rfc9110#section-9.2.2",
    quote:
      "A request method is considered idempotent if the intended effect on the server of multiple identical requests with that method is the same as the effect for a single such request.",
  },
  {
    id: "keys",
    title: "Idempotency keys for payment requests",
    url: "https://docs.example.com/payments/idempotency",
    site: "Payments docs",
    quote: "The client generates a unique key for each request and sends it along, so a retried request can be recognized and not applied twice.",
  },
  {
    id: "backoff",
    title: "Retrying with backoff and jitter",
    url: "https://engineering.example.org/retries-backoff-jitter",
    site: "Example Engineering",
    quote: "Adding jitter spreads the retries out, so clients that failed together do not all come back at the same moment.",
  },
];

export function CitationsPreview() {
  const text =
    "Retry only requests that are safe to repeat. GET, PUT and DELETE are idempotent, POST is not. For a POST, send an idempotency key so the server can drop the duplicate. Space the retries out with exponential backoff and add jitter.";
  return (
    <div className="flex w-full max-w-lg flex-col rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6">
      <ChatMessage from="user" author="Noor" text="Is it safe to retry a failed payment request?">
        Is it safe to retry a failed payment request?
      </ChatMessage>
      <ChatMessage author="Atlas" text={text}>
        <Citations sources={SOURCES}>
          <p className="leading-relaxed">
            Retry only requests that are safe to repeat. GET, PUT and DELETE are idempotent, POST is not
            <CitationMark source="rfc9110" />. For a POST, send an idempotency key so the server can drop the duplicate
            <CitationMark source="keys" />. Space the retries out with exponential backoff and add jitter
            <CitationMark source="backoff" />.
          </p>
        </Citations>
      </ChatMessage>
    </div>
  );
}
