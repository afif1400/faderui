"use client";

import { StatCard } from "@/components/ui/stat-card";

export function StatCardCell() {
  return <StatCard label="Revenue" value={48210} change={12.4} trend={[31, 34, 33, 37, 36, 41, 40, 48]} formatValue={(value) => `$${value.toLocaleString("en-US")}`} />;
}
