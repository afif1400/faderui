import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputList,
  FileInputRejections,
  FileInputTrigger,
  type FileRejection,
  formatFileSize,
} from "@/components/ui/file-input";

afterEach(() => {
  cleanup();
  for (const el of document.querySelectorAll("[data-ui-sdk-announcer]")) {
    el.remove();
  }
});

function TestUploader() {
  const [rejections, setRejections] = useState<FileRejection[]>([]);
  return (
    <FileInput
      aria-label="Design assets"
      multiple
      accept={[".md", "image/*"]}
      maxSize={1024}
      labels={{ browseFiles: "Select documents", fileListLabel: "Uploaded assets" }}
      onReject={setRejections}
    >
      <FileInputDropzone />
      <FileInputRejections rejections={rejections} />
      <FileInputList>
        <FileInputItem />
      </FileInputList>
    </FileInput>
  );
}

describe("FileInput", () => {
  test("passes axe, adds/removes files, shows rejections, and supports UI SDK agent", async () => {
    expect(formatFileSize(1024)).toMatch(/1/);
    const agent = createAgent();

    const { container, getByRole, getByText, queryByText } = render(
      <div>
        <TestUploader />
        <FileInput aria-label="Locked uploader" disabled>
          <FileInputTrigger>Locked</FileInputTrigger>
        </FileInput>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("button", { name: "Select documents" })).toBeTruthy();

    const snap = agent.snapshot();
    const uploaderEntry = snap.find((item) => item.component === "file-input");
    if (!uploaderEntry) throw new Error("Expected file-input in agent snapshot");

    const goodFile = new File(["hello world"], "readme.md", { type: "text/markdown" });
    const badFile = new File(["x".repeat(2048)], "huge.exe", { type: "application/octet-stream" });

    const addRes = await act(() =>
      agent.act({
        steps: [{ ref: uploaderEntry.ref, action: "addFiles", args: [[goodFile, badFile]] }],
      }),
    );
    expect(addRes.ok).toBe(true);
    expect(getByText("readme.md")).toBeTruthy();
    expect(within(container).getByRole("alert").textContent).toContain("huge.exe");
    expect((await axe(container)).violations).toEqual([]);

    const removeBtn = getByRole("button", { name: "Remove readme.md" });
    fireEvent.click(removeBtn);
    expect(queryByText("readme.md")).toBeNull();

    const secondFile = new File(["notes"], "notes.md", { type: "text/markdown" });
    await act(() =>
      agent.act({ steps: [{ ref: uploaderEntry.ref, action: "addFiles", args: [[secondFile]] }] }),
    );
    expect(getByText("notes.md")).toBeTruthy();

    const clearRes = await act(() =>
      agent.act({ steps: [{ ref: uploaderEntry.ref, action: "clear", args: [] }] }),
    );
    expect(clearRes.ok).toBe(true);
    expect(queryByText("notes.md")).toBeNull();

    const lockedEntry = snap.filter((item) => item.component === "file-input")[1];
    if (lockedEntry) {
      const refused = await act(() =>
        agent.act({ steps: [{ ref: lockedEntry.ref, action: "addFiles", args: [[goodFile]] }] }),
      );
      expect(refused.ok).toBe(false);
    }
  });
});
