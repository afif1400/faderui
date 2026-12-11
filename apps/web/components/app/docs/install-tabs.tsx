"use client";

import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";

/**
 * CLI / Manual switch for installing a component. Both panels are rendered on
 * the server and passed in as nodes; this only owns the tab state.
 */
export function InstallTabs({
  cli,
  manual,
}: {
  cli: ReactNode;
  manual: ReactNode;
}) {
  const t = useTranslations("Docs.install");
  return (
    <Tabs defaultValue="cli">
      <TabsList className="w-fit rounded-[12px] border border-border bg-card p-0.5">
        <TabsTab value="cli" className="h-8 rounded-[9px] py-0 text-[13.5px]">
          {t("cli")}
        </TabsTab>
        <TabsTab value="manual" className="h-8 rounded-[9px] py-0 text-[13.5px]">
          {t("manual")}
        </TabsTab>
      </TabsList>
      <TabsPanel value="cli" className="mt-4">
        {cli}
      </TabsPanel>
      <TabsPanel value="manual" className="mt-4">
        {manual}
      </TabsPanel>
    </Tabs>
  );
}
