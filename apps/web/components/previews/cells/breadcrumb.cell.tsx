"use client";

import { House } from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";

export function BreadcrumbCell() {
  return (
    <Breadcrumb
      items={[
        { label: "Drive", href: "#drive", icon: <House /> },
        { label: "Design", href: "#design" },
        { label: "Motion", href: "#motion" },
      ]}
      onNavigate={(_item, details) => details.cancel()}
    />
  );
}
