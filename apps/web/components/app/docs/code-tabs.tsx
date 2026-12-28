"use client";

import { useState } from "react";
import { useTranslations } from "use-intl";
import { CodeFile } from "@/components/app/docs/code-file";
import { CopyButton } from "@/components/app/docs/copy-button";
import { WORD, WORDS } from "@/components/app/docs/sheet-row";
import { sourceText } from "@/components/app/docs/source/code-html";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import type { SourceBundle, SourceRef } from "@/lib/source-cache";

/** An example that uses the component, and the component's own file. */
export function CodeTabs({ usage, bundle }: { usage: SourceRef; bundle: SourceBundle }) {
  const t = useTranslations("Docs.code");
  const [tab, setTab] = useState("usage");
  const source = bundle.files.find((file) => file.hash === bundle.selected) ?? (bundle.files[0] as SourceRef);
  const shown = tab === "usage" ? usage : source;
  return (
    <Tabs variant="underline" value={tab} onValueChange={(next) => next && setTab(next)} className="-mt-1.5 gap-2.5">
      <div className="flex items-center justify-between gap-4">
        <TabsList showIndicator={false} className={WORDS}>
          <TabsTab value="usage" className={WORD}>
            {t("example")}
          </TabsTab>
          <TabsTab value="source" className={`${WORD} font-mono text-[13px]`}>
            {source.path.split("/").pop()}
          </TabsTab>
        </TabsList>
        <CopyButton text={() => sourceText(shown.hash)} />
      </div>
      <TabsPanel value="usage" className="rounded-[16px]">
        <CodeFile file={usage} />
      </TabsPanel>
      <TabsPanel value="source" className="rounded-[16px]">
        <CodeFile file={source} />
      </TabsPanel>
    </Tabs>
  );
}
