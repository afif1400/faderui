"use client";

import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "use-intl";
import { CodeBlock } from "@/components/app/docs/code-block";
import { Link } from "@/lib/navigation";
import { SITE_URL } from "@/lib/site";
import type { SourceBundle } from "@/lib/source-cache";
import { loadSourceFile } from "@/lib/source-file-fn";
import { CopyButton } from "./copy-button";

/** All files as one text, each under a comment with its path. */
function allFilesText(bundle: SourceBundle) {
  return Promise.all(bundle.files.map((file) => loadSourceFile(file.hash))).then((loaded) =>
    loaded.map((file, index) => `// ${bundle.files[index].path}\n${file?.code ?? ""}`).join("\n\n"),
  );
}

/**
 * The shadcn-free install path: install the packages, add the theme once,
 * then the files at their paths. The files themselves are read in the Code
 * tab's browser; this lists them and copies them all at once.
 */
export function ManualInstall({ bundle }: { bundle: SourceBundle }) {
  const t = useTranslations("Docs.install");
  const { dependencies, layerImport, files } = bundle;

  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-[44em] text-sm text-muted-foreground">
        {t.rich("themeNotice", {
          command: `npx shadcn@latest add ${SITE_URL}/r/theme.json`,
          code: (chunks) => (
            <code className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-foreground">
              {chunks}
            </code>
          ),
          link: (chunks) => (
            <Link
              href="/docs/theme"
              className="inline-flex items-center gap-1 rounded-sm text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {chunks}
              <ArrowUpRight aria-hidden="true" className="size-3" />
            </Link>
          ),
        })}
      </p>

      {dependencies ? (
        <section>
          <h3 className="font-sans text-sm font-semibold text-foreground">{t("dependencies")}</h3>
          <div className="mt-3">
            <CodeBlock {...dependencies} />
          </div>
        </section>
      ) : null}

      {layerImport ? (
        <section>
          <h3 className="font-sans text-sm font-semibold text-foreground">{t("layer")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("layerHint")}</p>
          <div className="mt-3">
            <CodeBlock {...layerImport} />
          </div>
        </section>
      ) : null}

      <section>
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-sans text-sm font-semibold text-foreground">
            {t("addFiles", { count: files.length })}
          </h3>
          <CopyButton
            text={() => allFilesText(bundle)}
            label={t("copyAll")}
          />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{t("filesHint")}</p>
        <ul className="mt-3 max-h-72 overflow-y-auto rounded-[14px] border border-border py-2 font-mono text-xs">
          {files.map((file) => (
            <li key={file.hash} className="flex items-center gap-3 px-4 py-1">
              <span className="min-w-0 flex-1 truncate text-foreground">{file.path}</span>
              <span className="shrink-0 text-ink-3 tabular-nums">{file.lines}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
