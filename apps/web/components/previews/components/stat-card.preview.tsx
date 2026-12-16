"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const WEEKS = [
  {
    revenue: { value: 48210, change: 12.4, trend: [31, 34, 33, 37, 36, 41, 40, 48] },
    churn: { value: 2.1, change: -0.4, trend: [3.2, 3.1, 3.3, 2.9, 2.8, 2.6, 2.5, 2.1] },
  },
  {
    revenue: { value: 45960, change: -4.7, trend: [34, 33, 37, 36, 41, 40, 48, 46] },
    churn: { value: 2.6, change: 0.5, trend: [3.1, 3.3, 2.9, 2.8, 2.6, 2.5, 2.1, 2.6] },
  },
  {
    revenue: { value: 57385, change: 24.9, trend: [33, 37, 36, 41, 40, 48, 46, 57] },
    churn: { value: 2.6, change: 0, trend: [3.3, 2.9, 2.8, 2.6, 2.5, 2.1, 2.6, 2.6] },
  },
];

export function StatCardPreview() {
  const [week, setWeek] = useState(0);
  const { revenue, churn } = WEEKS[week % WEEKS.length] ?? WEEKS[0];

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-5">
      <div className="grid w-full gap-3 sm:grid-cols-2">
        <StatCard label="Weekly revenue" {...revenue} formatValue={(value) => usd.format(value)} />
        <StatCard
          label="Churn"
          {...churn}
          formatValue={(value) => `${value.toFixed(1)}%`}
          formatChange={(size) => `${size.toFixed(1)} pt`}
          // Fewer people leaving is good news, so a fall is the positive move here.
          tone={churn.change < 0 ? "positive" : churn.change > 0 ? "negative" : "neutral"}
        />
      </div>
      <Button variant="outline" size="sm" onClick={() => setWeek((current) => current + 1)}>
        Next week
      </Button>
    </div>
  );
}
