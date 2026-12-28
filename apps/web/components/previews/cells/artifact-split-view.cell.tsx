"use client";

import { ArtifactSplitView } from "@/components/ui/artifact-split-view";
import { Switch } from "@/components/ui/switch";

export function ArtifactSplitViewCell() {
  return (
    <ArtifactSplitView
      // A cell is short: the preview area gets the height that is left in it.
      className="[&_div.min-h-72]:h-32 [&_div.min-h-72]:min-h-0"
      title="Quiet hours"
      defaultVersionId="v2"
      defaultMode="preview"
      versions={["v1", "v2"].map((id) => ({
        id,
        label: id,
        filename: "quiet-hours.tsx",
        code: `<Switch aria-label="Quiet hours" />`,
        preview: <Switch defaultChecked aria-label="Quiet hours" />,
      }))}
    />
  );
}
