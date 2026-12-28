import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";
import { useFaqItems } from "@/components/app/landing/faq";
import { Sheet } from "@/components/app/library/gallery";
import { SOUND_COUNT, SOUND_SECONDS, SoundStrip } from "@/components/app/library/sounds";
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion";
import { Link } from "@/lib/navigation";
import { findCategory, findComponent } from "@/lib/registry";

const COMPONENT_COUNT = findCategory("components")?.components.length ?? 0;

/** Something from every shelf: the ones that say the most in one look. */
const PICKS = [
  "ai-prompt-input", "tool-approval", "task-plan", "diff-review",
  "calendar", "color-picker", "otp-input", "command",
  "waveform-scrubber", "eq-curve", "step-sequencer", "notification-stack",
].flatMap((slug) => findComponent("components", slug) ?? []);
/** A phone shows eight of them. */
const NOT_ON_PHONE = ["diff-review", "calendar", "step-sequencer", "notification-stack"];

/** What an AI does with a control, and the call for it. Each one is real UI SDK code. */
const CALLS = {
  see: "agent.snapshot()",
  use: 'agent.act({ steps: [{ ref: "Weight", action: "setValue", args: [300] }] })',
  ask: 'data-agent-confirm="Opens GitHub"',
  back: 'history.undoSource("agent")',
};

const TITLE = "text-[34px] leading-[1.04] font-semibold tracking-[-0.045em] text-balance md:text-[48px]";
const ROW_TEXT = "text-[17px] font-medium tracking-[-0.012em] md:text-[19px]";
/** The first column is as wide as the names on the first screen. */
const COLUMNS = "grid-cols-[minmax(0,1fr)] md:grid-cols-[16.75rem_minmax(0,1fr)]";

function Section({ id, title, line, more, children }: {
  id: string;
  title: string;
  line: string;
  more: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="site-wrap pt-24 md:pt-36">
      <div className="flex flex-col gap-x-10 gap-y-5 pb-8 md:flex-row md:items-end md:justify-between md:pb-11">
        <div>
          <h2 id={id} className={TITLE}>
            {title}
          </h2>
          <p className="mt-3.5 max-w-[34em] text-[17px] leading-normal text-balance text-muted-foreground md:text-lg">{line}</p>
        </div>
        <Link
          href={more.href}
          className="group/more inline-flex shrink-0 items-center gap-2 self-start rounded-sm text-[17px] font-medium md:self-auto md:pb-1 md:text-lg"
        >
          {more.label}
          <ArrowRight
            aria-hidden="true"
            className="size-4.5 transition-transform duration-200 group-hover/more:translate-x-0.5 motion-reduce:translate-none"
          />
        </Link>
      </div>
      {children}
    </section>
  );
}

function Take() {
  const t = useTranslations("Landing.take");
  return (
    <Section id="take" title={t("title")} line={t("line")} more={{ href: "/components", label: t("more", { count: COMPONENT_COUNT }) }}>
      <Sheet category="components" items={PICKS} notOnPhone={NOT_ON_PHONE} className="md:grid-cols-3 xl:grid-cols-4" />
    </Section>
  );
}

function Controls() {
  const t = useTranslations("Landing.controls");
  const rows: { does: string; call: string; gives: ReactNode }[] = [
    {
      does: t("see"),
      call: CALLS.see,
      gives: t.rich("sees", {
        light: (chunks) => <span className="dark:hidden">{chunks}</span>,
        dark: (chunks) => <span className="hidden dark:inline">{chunks}</span>,
      }),
    },
    {
      does: t("use"),
      call: CALLS.use,
      gives: (
        <span className="text-(color:--ai-ink)">
          {t.rich("uses", {
            old: (chunks) => <s className="mr-2 font-normal text-muted-foreground decoration-[1.5px]">{chunks}</s>,
            to: (chunks) => <span className="sr-only">{chunks}</span>,
          })}
        </span>
      ),
    },
    { does: t("ask"), call: CALLS.ask, gives: <span className="text-(color:--ai-ink)">{t("asks")}</span> },
    { does: t("back"), call: CALLS.back, gives: t("backs") },
  ];
  return (
    <Section id="controls" title={t("title")} line={t("line")} more={{ href: "/components#ai-agents", label: t("more") }}>
      <ul className="border-b border-border">
        {rows.map(({ does, call, gives }) => (
          <li
            key={call}
            className={`grid ${COLUMNS} items-baseline gap-y-1.5 border-t border-border py-5 md:grid-cols-[16.75rem_minmax(0,1fr)_auto] md:py-6`}
          >
            <span className={ROW_TEXT}>{does}</span>
            <code className="font-mono text-[14px] leading-6 wrap-anywhere text-muted-foreground md:pr-8 md:text-[15px]">{call}</code>
            <span className={`${ROW_TEXT} tabular-nums`}>{gives}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Hear() {
  const t = useTranslations("Landing.hear");
  return (
    <Section
      id="hear"
      title={t("title")}
      line={t("line", { count: SOUND_COUNT, seconds: SOUND_SECONDS })}
      more={{ href: "/sounds", label: t("more", { count: SOUND_COUNT }) }}
    >
      <SoundStrip />
    </Section>
  );
}

function Questions() {
  const t = useTranslations("Landing.faq");
  return (
    <section aria-labelledby="questions" className={`site-wrap grid ${COLUMNS} gap-y-8 pt-24 md:pt-36`}>
      <h2 id="questions" className={TITLE}>
        {t("title")}
      </h2>
      <Accordion variant="flush" className="w-full border-y border-border">
        {useFaqItems().map((item) => (
          <AccordionItem key={item.id} value={item.id}>
            <AccordionHeader>
              <AccordionTrigger className={`px-0 py-5 ${ROW_TEXT} hover:bg-transparent hover:text-foreground`}>{item.title}</AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel className="max-w-[42em] px-0 text-base leading-relaxed text-muted-foreground">{item.description}</AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

/** Under the first screen: what there is to take, what an AI does with it, how it sounds, and what people ask. */
export function HomeSections() {
  return (
    <>
      <Take />
      <Controls />
      <Hear />
      <Questions />
    </>
  );
}
