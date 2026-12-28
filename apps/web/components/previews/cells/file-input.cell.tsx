"use client";

import { FileInput, FileInputDropzone } from "@/components/ui/file-input";

export function FileInputCell() {
  return (
    <FileInput multiple sound>
      <FileInputDropzone />
    </FileInput>
  );
}
