"use client";

import { useState } from "react";
import { Alert, AlertActions, AlertDescription, AlertTitle, type AlertTone } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const START = ["storage", "domain", "invoice"];

export function AlertPreview() {
  const [open, setOpen] = useState(START);
  const [payment, setPayment] = useState<{ tone: AlertTone; title: string; text: string }>({
    tone: "destructive",
    title: "Payment failed",
    text: "Your bank declined the card that ends in 4242.",
  });
  const failed = payment.tone === "destructive";

  const toggle = (id: string) => (next: boolean) =>
    setOpen((current) => (next ? [...current, id] : current.filter((entry) => entry !== id)));

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Alert tone="info" dismissible sound open={open.includes("domain")} onOpenChange={toggle("domain")}>
        <AlertTitle>Your domain is being verified</AlertTitle>
        <AlertDescription>DNS changes can take up to an hour to reach everyone.</AlertDescription>
      </Alert>

      <Alert tone="warning" dismissible sound open={open.includes("storage")} onOpenChange={toggle("storage")}>
        <AlertTitle>Storage is almost full</AlertTitle>
        <AlertDescription>You have used 9.4 GB of 10 GB. New uploads stop at the limit.</AlertDescription>
      </Alert>

      {/* The tone changes in place: the icon redraws and the surface turns. */}
      <Alert tone={payment.tone} dismissible={!failed} sound open={open.includes("invoice")} onOpenChange={toggle("invoice")}>
        <AlertTitle>{payment.title}</AlertTitle>
        <AlertDescription>{payment.text}</AlertDescription>
        {failed ? (
          <AlertActions>
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                await new Promise((resolve) => setTimeout(resolve, 900));
                setPayment({
                  tone: "success",
                  title: "Payment received",
                  text: "Your plan stays active until 16 January.",
                });
              }}
            >
              Try again
            </Button>
          </AlertActions>
        ) : null}
      </Alert>

      {open.length < START.length ? (
        <Button size="sm" variant="ghost" className="self-center" onClick={() => setOpen(START)}>
          Bring them back
        </Button>
      ) : null}
    </div>
  );
}
