"use client";

import {
  createFileInputController,
  FileInput as UiFileInput,
  FileInputDropzone as UiFileInputDropzone,
  FileInputItem as UiFileInputItem,
  FileInputItemRemove as UiFileInputItemRemove,
  FileInputList as UiFileInputList,
  FileInputTrigger as UiFileInputTrigger,
  type FileRejection,
  formatFileSize,
  relativePath,
} from "@ui-sdk/react/file-input";
import { AlertCircle, File as FileIcon, Upload, X } from "lucide-react";
import { type ComponentProps, createContext, useContext } from "react";
import { useMessages } from "@/lib/i18n";
import { CHIP, KEY, LIT } from "@/lib/material";
import { useSound } from "@/lib/sound";
import { dismissSound } from "@/lib/sounds/dismiss";
import { dropSound } from "@/lib/sounds/drop";
import { errorSound } from "@/lib/sounds/error";
import { cn } from "@/lib/utils";
import { withClasses } from "@/lib/with-classes";

export { createFileInputController, formatFileSize, relativePath };
export type {
  FileInputChange,
  FileInputController,
  FileInputDropzoneState,
  FileInputDropzoneTarget,
  FileInputItemState,
  FileInputPasteTarget,
  FileInputState,
  FileInputValueChangeDetails,
  FileInputValueChangeReason,
  FileRejection,
  FileRejectionReason,
} from "@ui-sdk/react/file-input";

/** Default English labels and rejection messages for `FileInput`. */
export const fileInputMessages = {
  dropzoneTitle: "Drag and drop files here",
  dropzoneHint: "Or browse from your device or paste from clipboard.",
  browseFiles: "Browse files",
  fileListLabel: "Selected files",
  removeFile: "Remove {name}",
  rejectedFileType: "{name} has an unsupported file type.",
  rejectedTooLarge: "{name} exceeds the maximum file size.",
  rejectedTooSmall: "{name} is smaller than the minimum file size.",
  rejectedTooMany: "{name} exceeds the maximum number of files.",
  rejectedGeneric: "{name} could not be added.",
};

type FileInputTranslator = (
  key: keyof typeof fileInputMessages,
  values?: Record<string, string | number>,
) => string;

const FileInputMessagesContext = createContext<FileInputTranslator>(
  (key) => fileInputMessages[key],
);

const FileInputItemNameContext = createContext<string | undefined>(undefined);

export type FileInputProps = ComponentProps<typeof UiFileInput> & {
  /** Play tactile audio cues when files are added, removed, or rejected. Default: false */
  sound?: boolean;
  /** Localized copy and accessible label overrides for dropzone, list, and rejections. */
  labels?: Partial<typeof fileInputMessages>;
};

/**
 * Accessible file picker and drag-and-drop uploader built on `@ui-sdk/react/file-input`.
 * Validates file type, count, and size, announces changes politely, and submits with native forms.
 */
export function FileInput({
  sound = false,
  labels,
  onValueChange,
  onReject,
  className,
  children,
  ...props
}: FileInputProps) {
  const t = useMessages("fileInput", fileInputMessages, labels);
  const playDrop = useSound(dropSound, { enabled: sound });
  const playDismiss = useSound(dismissSound, { enabled: sound });
  const playError = useSound(errorSound, { enabled: sound });

  return (
    <FileInputMessagesContext.Provider value={t}>
      <UiFileInput
        {...props}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          if (details.canceled) return;
          if (sound) {
            if (details.added.length > 0) playDrop();
            else if (details.removed.length > 0) playDismiss();
          }
        }}
        onReject={(rejected, details) => {
          onReject?.(rejected, details);
          if (sound && rejected.length > 0) playError();
        }}
        className={withClasses(className, "flex w-full flex-col gap-3 data-[disabled]:opacity-50")}
      >
        {children}
      </UiFileInput>
    </FileInputMessagesContext.Provider>
  );
}

export type FileInputDropzoneProps = ComponentProps<typeof UiFileInputDropzone>;

/** Drag-and-drop and clipboard paste surface that reacts to accepted or rejected file drags. */
export function FileInputDropzone({ className, children, ...props }: FileInputDropzoneProps) {
  const t = useContext(FileInputMessagesContext);

  return (
    <UiFileInputDropzone
      {...props}
      className={withClasses(
        className,
        "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-surface-2/60 px-5 py-7 text-center",
        "transition-[background-color,border-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:border-foreground/35 hover:bg-surface-2",
        "data-[dragging]:border-fader-accent data-[dragging]:bg-fader-accent/8",
        "data-[drag-accept]:border-fader-accent data-[drag-accept]:bg-fader-accent/10 data-[drag-accept]:scale-[1.01]",
        "data-[drag-reject]:border-destructive data-[drag-reject]:bg-destructive/10",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
        "motion-reduce:transition-none motion-reduce:data-[drag-accept]:scale-100",
      )}
    >
      {children ?? (
        <>
          <span
            aria-hidden="true"
            className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs"
          >
            <Upload className="size-4" />
          </span>
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-foreground">{t("dropzoneTitle")}</p>
            <p className="text-xs text-muted-foreground">{t("dropzoneHint")}</p>
          </div>
          <FileInputTrigger className="mt-1">{t("browseFiles")}</FileInputTrigger>
        </>
      )}
    </UiFileInputDropzone>
  );
}

export type FileInputTriggerVariant = "primary" | "secondary" | "outline";
export type FileInputTriggerSize = "sm" | "md";

const TRIGGER_VARIANT_CLASSES: Record<FileInputTriggerVariant, string> = {
  primary: `border-transparent bg-primary text-primary-foreground hover:bg-primary/90 ${KEY}`,
  secondary:
    `border-border bg-secondary text-secondary-foreground hover:border-border-strong hover:bg-surface-3 ${LIT}`,
  outline:
    `text-foreground hover:border-border-strong hover:bg-surface-2 ${CHIP}`,
};

const TRIGGER_SIZE_CLASSES: Record<FileInputTriggerSize, string> = {
  sm: "h-8 gap-1.5 rounded-full px-3.5 text-xs",
  md: "h-9 gap-2 rounded-full px-4 text-sm",
};

export type FileInputTriggerProps = ComponentProps<typeof UiFileInputTrigger> & {
  /** Visual emphasis of the file picker trigger button. Default: "outline" */
  variant?: FileInputTriggerVariant;
  /** Height and padding preset of the trigger button. Default: "sm" */
  size?: FileInputTriggerSize;
};

/** Keyboard-accessible button that opens the system file picker for `FileInput`. */
export function FileInputTrigger({
  variant = "outline",
  size = "sm",
  className,
  children,
  ...props
}: FileInputTriggerProps) {
  const t = useContext(FileInputMessagesContext);

  return (
    <UiFileInputTrigger
      {...props}
      className={withClasses(
        className,
        "inline-flex shrink-0 cursor-pointer select-none items-center justify-center border font-medium whitespace-nowrap",
        "transition-[background-color,border-color,color,box-shadow,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:transition-none motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-45 data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
        TRIGGER_VARIANT_CLASSES[variant],
        TRIGGER_SIZE_CLASSES[size],
      )}
    >
      {children ?? t("browseFiles")}
    </UiFileInputTrigger>
  );
}

export type FileInputListProps = ComponentProps<typeof UiFileInputList>;

/** Keyboard-navigable list displaying every accepted file in `FileInput`. */
export function FileInputList({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  ...props
}: FileInputListProps) {
  const t = useContext(FileInputMessagesContext);

  return (
    <UiFileInputList
      {...props}
      aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : t("fileListLabel"))}
      aria-labelledby={ariaLabelledBy}
      className={withClasses(className, "flex flex-col gap-2 empty:hidden")}
    />
  );
}

export type FileInputItemProps = ComponentProps<typeof UiFileInputItem>;

/** Individual file row rendered inside `FileInputList` with filename, formatted size, and remove action. */
export function FileInputItem({ className, children, ...props }: FileInputItemProps) {
  return (
    <UiFileInputItem
      {...props}
      className={withClasses(
        className,
        "flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground shadow-xs",
        "transition-colors duration-150 ease-[var(--ease-fader-out)] hover:border-border-strong",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-[disabled]:opacity-50 motion-reduce:transition-none",
      )}
    >
      {(state) => (
        <FileInputItemNameContext.Provider value={state.file.name}>
          {typeof children === "function" ? (
            children(state)
          ) : children !== undefined ? (
            children
          ) : (
            <>
              <FileIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium text-foreground">{state.file.name}</span>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {formatFileSize(state.file.size)}
                </span>
              </div>
              <FileInputItemRemove />
            </>
          )}
        </FileInputItemNameContext.Provider>
      )}
    </UiFileInputItem>
  );
}

export type FileInputItemRemoveProps = ComponentProps<typeof UiFileInputItemRemove>;

/** Compact action button inside `FileInputItem` that removes its associated file. */
export function FileInputItemRemove({
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: FileInputItemRemoveProps) {
  const t = useContext(FileInputMessagesContext);
  const fileName = useContext(FileInputItemNameContext);

  return (
    <UiFileInputItemRemove
      {...props}
      aria-label={ariaLabel ?? (fileName ? t("removeFile", { name: fileName }) : undefined)}
      className={withClasses(
        className,
        "ml-auto inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground",
        "transition-[background-color,color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale)",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:opacity-40 data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
      )}
    >
      {children ?? <X aria-hidden="true" className="size-3.5" />}
    </UiFileInputItemRemove>
  );
}

function formatRejectionMessage(rejection: FileRejection, t: FileInputTranslator): string {
  const reason = rejection.reasons[0];
  if (reason === "file-type") return t("rejectedFileType", { name: rejection.file.name });
  if (reason === "file-too-large") return t("rejectedTooLarge", { name: rejection.file.name });
  if (reason === "file-too-small") return t("rejectedTooSmall", { name: rejection.file.name });
  if (reason === "too-many-files") return t("rejectedTooMany", { name: rejection.file.name });
  return t("rejectedGeneric", { name: rejection.file.name });
}

export type FileInputRejectionsProps = ComponentProps<"div"> & {
  /** Rejected files reported by `FileInput`'s `onReject` callback. */
  rejections: readonly FileRejection[];
};

/** Accessible rejection summary rendered below `FileInputDropzone` when files fail validation. */
export function FileInputRejections({
  rejections,
  className,
  ...props
}: FileInputRejectionsProps) {
  const t = useContext(FileInputMessagesContext);

  if (rejections.length === 0) return null;

  return (
    <div
      role="alert"
      data-slot="file-input-rejections"
      {...props}
      className={cn(
        "rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive",
        className,
      )}
    >
      <ul className="flex flex-col gap-1">
        {rejections.map((rejection) => (
          <li
            key={`${rejection.file.name}-${rejection.file.size}-${rejection.file.lastModified}-${rejection.reasons.join(",")}`}
            className="flex items-center gap-2"
          >
            <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{formatRejectionMessage(rejection, t)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
