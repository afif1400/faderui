"use client";

import { DataTable } from "@/components/ui/data-table";

const SERVICES = [
  { id: "1", name: "edge-router", region: "iad1", ms: 14 },
  { id: "2", name: "registry-cdn", region: "hnd1", ms: 19 },
  { id: "3", name: "auth-gateway", region: "fra1", ms: 28 },
];

export function DataTableCell() {
  return (
    <DataTable
      sound
      caption="Services"
      selectable={false}
      filterable={false}
      columnToggle={false}
      data={SERVICES}
      getRowId={(row) => row.id}
      defaultSort={{ column: "ms", direction: "asc" }}
      columns={[
        { id: "name", header: "Service", cell: (row) => <span className="font-medium">{row.name}</span> },
        { id: "ms", header: "Latency", align: "right", accessor: (row) => row.ms, cell: (row) => <span className="tabular-nums">{row.ms} ms</span> },
      ]}
    />
  );
}
