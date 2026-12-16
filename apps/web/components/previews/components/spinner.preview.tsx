"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function SpinnerPreview() {
  const [exporting, setExporting] = useState(true);

  useEffect(() => {
    if (!exporting) return;
    const timer = setTimeout(() => setExporting(false), 6000);
    return () => clearTimeout(timer);
  }, [exporting]);

  return (
    <div className="flex flex-col items-center gap-8">
      <Spinner size="lg" label="Rendering stems" showLabel className="flex-col gap-4 text-foreground" />
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          aria-disabled={exporting}
          onClick={() => setExporting(true)}
          className="min-w-36"
        >
          {exporting ? (
            <Spinner size="sm" label="Exporting" showLabel className="[&>:last-child]:text-sm" />
          ) : (
            <>
              <Download aria-hidden="true" className="size-4" />
              Export mix
            </>
          )}
        </Button>
        <Spinner label="Syncing project" className="text-muted-foreground" />
      </div>
    </div>
  );
}
