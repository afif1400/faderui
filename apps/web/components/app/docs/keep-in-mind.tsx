import { useTranslations } from "use-intl";
import { DOC_FOCUS, DocSection } from "@/components/app/docs/doc-layout";
import { cn } from "@/lib/utils";

export function KeepInMind() {
  const t = useTranslations("Docs.keepInMind");
  return (
    <DocSection
      id="keep-in-mind"
      title={t("title")}
      intro={
        <p className="text-[15px] leading-7">
          {t.rich("body", {
            link: (chunks) => (
              <a
                href="https://github.com/afif1400/faderui/issues"
                target="_blank"
                rel="noreferrer noopener"
                className={cn(
                  "rounded-sm text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-foreground",
                  DOC_FOCUS,
                )}
              >
                {chunks}
              </a>
            ),
          })}
        </p>
      }
    />
  );
}
