"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function AlertCell() {
  return (
    <Alert tone="warning" dismissible>
      <AlertTitle>Storage is almost full</AlertTitle>
      <AlertDescription>9.4 of 10 GB used.</AlertDescription>
    </Alert>
  );
}
