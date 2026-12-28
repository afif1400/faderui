"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";

export function TabsCell() {
  return (
    <Tabs defaultValue="tests" sound className="w-max shrink-0">
      <TabsList aria-label="View">
        <TabsTab value="code">Code</TabsTab>
        <TabsTab value="tests">Tests</TabsTab>
        <TabsTab value="logs">Logs</TabsTab>
      </TabsList>
      <TabsPanel value="code" />
      <TabsPanel value="tests" />
      <TabsPanel value="logs" />
    </Tabs>
  );
}
