"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { CodeBlock } from "@/components/app/docs/code-block";
import { CodeFile } from "@/components/app/docs/code-file";
import { sourceText } from "@/components/app/docs/source/code-html";
import { TEXT_LINK } from "@/components/app/docs/text-link";
import { installCommand } from "@/lib/install-command";
import { Link } from "@/lib/navigation";
import { usePackageManager } from "@/lib/package-manager";
import type { SourceBundle, SourceRef } from "@/lib/source-cache";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";

/** All files as one text, each under a comment with its path. */
async function allFilesText({ files }: SourceBundle) {
  const texts = await Promise.all(files.map((file) => sourceText(file.hash)));
  return texts.map((text, index) => `// ${files[index]?.path}\n${text}`).join("\n\n");
}

/** One file by its path, which opens in place. */
function FileRow({ file }: { file: SourceRef }) {
  const t = useTranslations("Docs.install");
  const [open, setOpen] = useState(false);
  return (
    <li className="border-t border-border">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="group/file flex h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-sm text-left font-mono text-[13px]"
        >
          <span className="min-w-0 truncate">{file.path}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn("size-4 shrink-0 text-ink-3 transition-transform duration-200 group-hover/file:text-foreground", open && "rotate-180")}
          />
        </button>
        <CopyButton
          text={() => sourceText(file.hash)}
          ariaLabel={t("copyFile", { path: file.path })}
          className="border-transparent bg-transparent hover:bg-surface-2"
        />
      </div>
      {open ? (
        <div className="pb-4">
          <CodeFile file={file} />
        </div>
      ) : null}
    </li>
  );
}

/** The way without the shadcn CLI: the theme once, the packages, then every file at its path. */
export function ManualInstall({ bundle }: { bundle: SourceBundle }) {
  const t = useTranslations("Docs.install");
  const manager = usePackageManager();
  const { dependencies, layerImport, files } = bundle;
  const heading = "text-[15px] font-medium";
  const text = "max-w-[42em] text-[15px] leading-relaxed text-pretty text-muted-foreground";
  return (
    <div className="flex flex-col gap-8">
      <p className={text}>
        {t.rich("themeNotice", {
          command: installCommand("theme", manager),
          code: (chunks) => <code className="font-mono text-[0.92em] wrap-anywhere text-foreground">{chunks}</code>,
          link: (chunks) => (
            <Link href="/docs/theme" className={TEXT_LINK}>
              {chunks}
            </Link>
          ),
        })}
      </p>
      {dependencies ? (
        <section>
          <h3 className={cn(heading, "mb-3")}>{t("dependencies")}</h3>
          <CodeBlock {...dependencies[manager]} />
        </section>
      ) : null}
      {layerImport ? (
        <section>
          <h3 className={heading}>{t("layer")}</h3>
          <p className={cn(text, "mt-1 mb-3")}>{t("layerHint")}</p>
          <CodeBlock {...layerImport} />
        </section>
      ) : null}
      <section>
        <div className="flex items-end justify-between gap-6 pb-4">
          <div>
            <h3 className={heading}>{t("addFiles", { count: files.length })}</h3>
            <p className={cn(text, "mt-1")}>{t("filesHint")}</p>
          </div>
          {files.length > 1 ? <CopyButton text={() => allFilesText(bundle)} label={t("copyAll")} className="shrink-0" /> : null}
        </div>
        <ul className="border-b border-border">
          {files.map((file) => (
            <FileRow key={file.hash} file={file} />
          ))}
        </ul>
      </section>
    </div>
  );
}
