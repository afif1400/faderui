"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";

export function TabsCell() {
  return (
    <Tabs defaultValue="code" sound className="w-fit">
      <TabsList aria-label="View">
        <TabsTab value="preview">Preview</TabsTab>
        <TabsTab value="code">Code</TabsTab>
        <TabsTab value="tests">Tests</TabsTab>
      </TabsList>
      <TabsPanel value="preview" />
      <TabsPanel value="code" />
      <TabsPanel value="tests" />
    </Tabs>
  );
}
