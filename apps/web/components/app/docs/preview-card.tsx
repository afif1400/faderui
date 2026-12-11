"use client";

import { type CSSProperties, type ReactNode, useId, useState } from "react";
import { useTranslations } from "use-intl";
import { SpeedQuickToggle } from "@/components/app/chrome/speed-control";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import type { SourceBundle, SourceRef } from "@/lib/source-cache";
import { cn } from "@/lib/utils";
import { CODE_BODY_CLASS } from "./code-block";
import { CopyButton } from "./copy-button";
import { InstallCommand } from "./install-command";
import { ManualInstall } from "./manual-install";
import {
  PreviewExpand,
  PreviewExpandStage,
  PreviewExpandToggle,
  PreviewReplayToggle,
} from "./preview-fullscreen";
import { CodeHtml, sourceText } from "./source/code-html";
import { SourceBrowser } from "./source/source-browser";

const TRIGGER_CLASS = "h-8 rounded-lg px-3 py-0 text-[13.5px]";

// A dot grid behind the demo, 22px apart, in a tenth of the ink.
const STAGE_DOTS: CSSProperties = {
  backgroundImage:
    "radial-gradient(color-mix(in oklab, var(--foreground) 10%, transparent) 1px, transparent 1.2px)",
  backgroundSize: "22px 22px",
  backgroundPosition: "11px 11px",
};

/**
 * One demo: the live preview on a dotted stage with Replay and Expand, and
 * its code attached underneath, sharing the frame's edge. The code tabs are
 * the usage, the component's source, and, when `install` is given, the CLI
 * command and the manual steps.
 */
export function PreviewCard({
  stageId,
  minHeight,
  preview,
  usage,
  bundle,
  title,
  install,
}: {
  stageId: string;
  minHeight: string;
  preview: ReactNode;
  usage: SourceRef;
  bundle: SourceBundle;
  /** Shown in the stage's toolbar, as the section's heading. */
  title?: string;
  install?: { slug: string; manual: SourceBundle | null };
}) {
  const t = useTranslations("Docs.component");
  const te = useTranslations("Docs.previewExpand");
  const ti = useTranslations("Docs.install");
  const [tab, setTab] = useState("usage");
  const bodyId = useId();
  // A component of several files gets the file browser, with its own copy
  // buttons; a single file shows like the usage code.
  const browse = bundle.files.length > 1;
  const source = bundle.files.find((file) => file.hash === bundle.selected) ?? bundle.files[0];
  const shown = tab === "usage" ? usage : tab === "source" && !browse ? source : null;

  return (
    <PreviewExpand stageId={stageId}>
      <div className="overflow-hidden rounded-[20px] border border-border bg-card">
        <div style={STAGE_DOTS}>
          <div className="flex items-center justify-between gap-3 px-3 pt-3 sm:pl-5">
            {title ? (
              <h2 className="min-w-0 truncate font-sans text-[15px] font-semibold text-foreground">
                {title}
              </h2>
            ) : (
              <span />
            )}
            <div className="flex shrink-0 items-center gap-1.5">
              <SpeedQuickToggle />
              <PreviewReplayToggle label={te("replayLabel")} />
              <PreviewExpandToggle label={te("expandLabel")} />
            </div>
          </div>
          <PreviewExpandStage
            className={cn(
              "flex items-center justify-center px-4 pt-6 pb-10 data-[expanded]:rounded-none",
              minHeight,
            )}
          >
            {preview}
          </PreviewExpandStage>
        </div>

        <div className="relative border-t border-border bg-background">
          <Tabs value={tab} onValueChange={(next) => next && setTab(next)} className="gap-0">
            <div className="border-b border-border p-2 pr-14">
              <TabsList className="gap-0.5 border-0 bg-transparent p-0">
                <TabsTab value="usage" className={TRIGGER_CLASS}>
                  {t("usage")}
                </TabsTab>
                <TabsTab value="source" className={TRIGGER_CLASS}>
                  {t("code")}
                </TabsTab>
                {install ? (
                  <TabsTab value="install" className={TRIGGER_CLASS}>
                    {t("install")}
                  </TabsTab>
                ) : null}
                {install?.manual ? (
                  <TabsTab value="manual" className={TRIGGER_CLASS}>
                    {ti("manual")}
                  </TabsTab>
                ) : null}
              </TabsList>
            </div>
            <TabsPanel value="usage" className="mt-0 rounded-none">
              <CodeHtml
                key={usage.hash}
                id={`${bodyId}-usage`}
                hash={usage.hash}
                lines={usage.lines}
                className={cn(CODE_BODY_CLASS, "max-h-[360px] overflow-auto")}
              />
            </TabsPanel>
            <TabsPanel value="source" className="mt-0 rounded-none">
              {browse ? (
                <SourceBrowser bundle={bundle} id={`${bodyId}-source`} />
              ) : (
                <CodeHtml
                  key={source.hash}
                  id={`${bodyId}-source`}
                  hash={source.hash}
                  lines={source.lines}
                  className={cn(CODE_BODY_CLASS, "max-h-[520px] overflow-auto")}
                />
              )}
            </TabsPanel>
            {install ? (
              <TabsPanel value="install" className="mt-0 rounded-none p-3 sm:p-4">
                <p className="mb-3 text-sm text-muted-foreground">{t("installDescription")}</p>
                <InstallCommand slug={install.slug} />
              </TabsPanel>
            ) : null}
            {install?.manual ? (
              <TabsPanel value="manual" className="mt-0 rounded-none p-3 sm:p-4">
                <ManualInstall bundle={install.manual} />
              </TabsPanel>
            ) : null}
          </Tabs>
          {/* Outside the Tabs root: its MotionConfig and layoutRoot would drive
              the button's hover scale and icon swap too. */}
          {shown ? (
            <div className="absolute top-2 right-2 flex items-center gap-3">
              <span className="hidden max-w-56 truncate font-mono text-xs text-ink-3 md:inline">
                {shown.path.split("/").pop()}
              </span>
              <CopyButton text={() => sourceText(shown.hash)} />
            </div>
          ) : null}
        </div>
      </div>
    </PreviewExpand>
  );
}
