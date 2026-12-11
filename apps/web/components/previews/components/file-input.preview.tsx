"use client";

import { useState } from "react";
import {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputList,
  FileInputRejections,
  type FileRejection,
} from "@/components/ui/file-input";

export function FileInputPreview() {
  const [rejections, setRejections] = useState<FileRejection[]>([]);

  return (
    <div className="w-full max-w-md">
      <FileInput
        multiple
        accept={["image/*", ".pdf", ".md"]}
        maxFiles={4}
        maxSize={5_000_000}
        sound
        onValueChange={() => setRejections([])}
        onReject={(next) => setRejections(next)}
      >
        <FileInputDropzone />
        <FileInputRejections rejections={rejections} />
        <FileInputList>
          <FileInputItem />
        </FileInputList>
      </FileInput>
    </div>
  );
}
