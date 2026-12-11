"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { createToaster, ToastRegion } from "@/components/ui/toast";

export function ToastPreview() {
  const [toaster] = useState(() => createToaster());

  useEffect(() => () => toaster.dismiss(), [toaster]);

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button
        variant="primary"
        size="sm"
        onClick={() =>
          toaster.success("Theme tokens saved", {
            description: "Updated globals.css with your accent palette.",
            action: { label: "Undo", onAction: () => toaster.info("Changes reverted") },
          })
        }
      >
        Show success
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          toaster.error("Registry check failed", {
            description: "One exported prop is missing a JSDoc description.",
          })
        }
      >
        Show error
      </Button>
      <ToastRegion toaster={toaster} />
    </div>
  );
}
