"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";

export function TabsPreview() {
  return (
    <div className="w-full max-w-sm">
      <Tabs defaultValue="motion" sound>
        <TabsList aria-label="Component details">
          <TabsTab value="motion">Motion</TabsTab>
          <TabsTab value="tokens">Tokens</TabsTab>
          <TabsTab value="agents">Agents</TabsTab>
        </TabsList>
        <TabsPanel value="motion" className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Springs follow the Speed fader and strip spatial movement under reduced motion.
        </TabsPanel>
        <TabsPanel value="tokens" className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Paper light and obsidian dark surfaces share one semantic token vocabulary.
        </TabsPanel>
        <TabsPanel value="agents" className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Every interactive state is inspectable and operable through UI SDK agents.
        </TabsPanel>
      </Tabs>
    </div>
  );
}
