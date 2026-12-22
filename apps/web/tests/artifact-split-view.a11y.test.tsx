import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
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

  test("shows and marks the latest version as versions arrive, until one is picked", async () => {
    const version = (id: string) => ({ id, label: id, code: `code ${id}`, preview: `Preview ${id}` });
    const { container, getByRole, rerender } = render(<ArtifactSplitView title="Card" versions={[]} />);
    const shown = () => {
      const versions = container.querySelector('[aria-label="Artifact version"]');
      return [
        container.querySelector('[aria-label="Artifact live preview"]')?.textContent,
        versions?.querySelector('[aria-checked="true"]')?.textContent ?? null,
      ];
    };

    rerender(<ArtifactSplitView title="Card" versions={[version("v1")]} />);
    expect(shown()).toEqual(["Preview v1", null]);
    rerender(<ArtifactSplitView title="Card" versions={[version("v1"), version("v2")]} />);
    expect(shown()).toEqual(["Preview v2", "v2"]);

    fireEvent.click(getByRole("radio", { name: "v1" }));
    expect(shown()).toEqual(["Preview v1", "v1"]);
    rerender(
      <ArtifactSplitView title="Card" versions={[version("v1"), version("v2"), version("v3")]} />,
    );
    expect(shown()).toEqual(["Preview v1", "v1"]);
  });

  test("keeps the app's own aria-label, and uses the title without one", () => {
    const { getByRole } = render(
      <div>
        <ArtifactSplitView title="Card" code="a" preview="p" aria-label="Pricing card workbench" />
        <ArtifactSplitView title="Chart" code="b" preview="q" />
      </div>,
    );
    expect(getByRole("region", { name: "Pricing card workbench" })).toBeTruthy();
    expect(getByRole("region", { name: "Chart" })).toBeTruthy();
  });

  test("says Copied only when the clipboard took the code, and that the copy failed when it did not", async () => {
    const own = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    const setClipboard = (value: unknown) =>
      Object.defineProperty(navigator, "clipboard", { configurable: true, value });
    const { container, getByRole } = render(
      <ArtifactSplitView title="Card" code="const a = 1;" preview="p" />,
    );
    const button = getByRole("button", { name: "Copy source code" });
    const copy = () =>
      act(async () => {
        fireEvent.click(button);
      });
    const says = () => ({
      name: button.getAttribute("aria-label"),
      text: button.textContent,
      announced: container.querySelector("[aria-live]")?.textContent,
    });

    try {
      setClipboard({ writeText: () => Promise.reject(new Error("refused")) });
      await copy();
      expect(says()).toEqual({ name: "Copy failed", text: "Failed", announced: "Copy failed" });
      expect((await axe(container)).violations).toEqual([]);

      const written: string[] = [];
      setClipboard({ writeText: async (text: string) => void written.push(text) });
      await copy();
      expect(written).toEqual(["const a = 1;"]);
      expect(says()).toEqual({ name: "Copied", text: "Copied", announced: "" });

      // Outside a secure context there is no clipboard at all.
      setClipboard(undefined);
      await copy();
      expect(says()).toEqual({ name: "Copy failed", text: "Failed", announced: "Copy failed" });
    } finally {
      if (own) Object.defineProperty(navigator, "clipboard", own);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  test("starts at a defaultLayout below the usual smallest pane", async () => {
    const { getAllByRole } = render(
      <div>
        <ArtifactSplitView title="Narrow" code="a" preview="p" defaultLayout={[10, 90]} />
        <ArtifactSplitView title="Default" code="b" preview="q" />
      </div>,
    );
    // The panes are laid out after the first paint.
    await waitFor(() => {
      const handles = getAllByRole("separator").map((handle) => [
        handle.getAttribute("aria-valuenow"),
        handle.getAttribute("aria-valuemin"),
      ]);
      expect(handles).toEqual([
        ["10", "10"],
        ["56", "28"],
      ]);
    });
  });
});
