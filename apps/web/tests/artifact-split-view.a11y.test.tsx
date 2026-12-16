import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { ArtifactSplitView, type ArtifactVersion } from "@/components/ui/artifact-split-view";

afterEach(cleanup);

const VERSIONS: ArtifactVersion[] = [
  {
    id: "v1",
    label: "v1",
    filename: "card-v1.tsx",
    code: "export const Card = () => <div>v1</div>;",
    preview: <div>Preview v1</div>,
  },
  {
    id: "v2",
    label: "v2",
    filename: "card-v2.tsx",
    code: "export const Card = () => <div>v2</div>;",
    preview: <div>Preview v2</div>,
  },
];

describe("ArtifactSplitView", () => {
  test("passes axe across split/code/preview modes, version switching, and UI SDK agent", async () => {
    const agent = createAgent();
    const { container } = render(
      <ArtifactSplitView title="Card Artifact" versions={VERSIONS} defaultVersionId="v2" />,
    );

    const scoped = within(container);
    expect(scoped.getByText("Preview v2")).toBeTruthy();
    expect(scoped.getByText("card-v2.tsx")).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);

    const snap = agent.snapshot();
    const segments = snap.filter((item) => item.component === "segmented-control" && !item.offPage);
    expect(segments.length).toBe(2);

    const versionSeg = segments[0];
    const modeSeg = segments[1];
    if (!versionSeg || !modeSeg) throw new Error("Expected version and mode segmented controls");

    const verRes = await act(() =>
      agent.act({ steps: [{ ref: versionSeg.ref, action: "setValue", args: ["v1"] }] }),
    );
    expect(verRes.ok).toBe(true);
    expect(scoped.getByText("Preview v1")).toBeTruthy();
    expect(scoped.getByText("card-v1.tsx")).toBeTruthy();

    const codeRes = await act(() =>
      agent.act({ steps: [{ ref: modeSeg.ref, action: "setValue", args: ["code"] }] }),
    );
    expect(codeRes.ok).toBe(true);
    expect(scoped.queryByText("Preview v1")).toBeNull();
    expect((await axe(container)).violations).toEqual([]);

    const previewRes = await act(() =>
      agent.act({ steps: [{ ref: modeSeg.ref, action: "setValue", args: ["preview"] }] }),
    );
    expect(previewRes.ok).toBe(true);
    expect(scoped.getByText("Preview v1")).toBeTruthy();

    const copyBtn = scoped.getByRole("button", { name: "Copy source code" });
    await act(async () => {
      fireEvent.click(copyBtn);
    });
    expect(scoped.getByRole("button", { name: "Copied" })).toBeTruthy();
  });
});
