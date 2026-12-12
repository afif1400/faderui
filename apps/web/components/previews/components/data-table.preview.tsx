"use client";

import { useState } from "react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { cn } from "@/lib/utils";

type DeploymentRow = {
  id: string;
  service: string;
  region: string;
  status: "Ready" | "Building" | "Degraded";
  latencyMs: number;
  updated: string;
};

const DEPLOYMENTS: DeploymentRow[] = [
  {
    id: "dep-edge-01",
    service: "edge-router",
    region: "iad1",
    status: "Ready",
    latencyMs: 14,
    updated: "2m ago",
  },
  {
    id: "dep-auth-02",
    service: "auth-gateway",
    region: "fra1",
    status: "Ready",
    latencyMs: 28,
    updated: "9m ago",
  },
  {
    id: "dep-eval-03",
    service: "agent-runner",
    region: "sfo1",
    status: "Building",
    latencyMs: 41,
    updated: "14m ago",
  },
  {
    id: "dep-sync-04",
    service: "registry-cdn",
    region: "hnd1",
    status: "Ready",
    latencyMs: 19,
    updated: "31m ago",
  },
  {
    id: "dep-hook-05",
    service: "webhook-relay",
    region: "cdg1",
    status: "Degraded",
    latencyMs: 112,
    updated: "1h ago",
  },
];

const COLUMNS: DataTableColumn<DeploymentRow>[] = [
  {
    id: "service",
    header: "Service",
    hideable: false,
    cell: (row) => <span className="font-medium text-foreground">{row.service}</span>,
  },
  {
    id: "region",
    header: "Region",
    cell: (row) => (
      <span className="font-mono text-xs text-muted-foreground">{row.region}</span>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: (row) => (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs font-medium text-foreground">
        <span
          aria-hidden="true"
          className={cn(
            "size-1.5 rounded-full",
            row.status === "Ready"
              ? "bg-foreground"
              : row.status === "Building"
                ? "bg-muted-foreground"
                : "border border-foreground bg-transparent",
          )}
        />
        {row.status}
      </span>
    ),
  },
  {
    id: "latencyMs",
    header: "Latency",
    align: "right",
    accessor: (row) => row.latencyMs,
    cell: (row) => (
      <span className="font-mono text-[13px] text-foreground tabular-nums">
        {row.latencyMs} ms
      </span>
    ),
  },
  {
    id: "updated",
    header: "Updated",
    align: "right",
    sortable: false,
    cell: (row) => <span className="text-xs text-muted-foreground">{row.updated}</span>,
  },
];

export function DataTablePreview() {
  const [selectedRows, setSelectedRows] = useState<string[]>(["dep-edge-01"]);

  return (
    <div className="w-full max-w-2xl">
      <DataTable
        sound
        caption="Production deployments"
        columns={COLUMNS}
        data={DEPLOYMENTS}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.service}
        selectedRows={selectedRows}
        onSelectedRowsChange={setSelectedRows}
        defaultSort={{ column: "latencyMs", direction: "asc" }}
      />
    </div>
  );
}
