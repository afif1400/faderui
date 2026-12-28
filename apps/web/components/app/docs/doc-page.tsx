import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { CopyPage } from "@/components/app/docs/copy-page";
import { AnchorHeading } from "@/components/app/docs/heading-anchor";
import { OnThisPage } from "@/components/app/docs/on-this-page";
import { PageTitle } from "@/components/app/page-title";
import { Link } from "@/lib/navigation";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

export type DocPart = {
  id: string;
  title: string;
  /** Its name in the list beside the page, when the title is a long one. */
  name?: string;
  body: ReactNode;
};

/** A part's `p` and `h3` need no classes of their own. */
const TEXT = cn(
  "mt-3 space-y-5 [&>ul:first-child]:mt-5",
  "[&>p]:max-w-[44em] [&>p]:leading-relaxed [&>p]:text-pretty [&>p]:text-muted-foreground",
  "[&>h3]:pt-4 [&>h3]:text-[17px] [&>h3]:font-medium [&>h3]:tracking-[-0.012em] [&>h3+p]:-mt-3",
);

/** A docs page: its name, its parts, and on a wide screen the list of them beside it. */
export function DocPage({ title, line, path, parts, under, children }: {
  title: string;
  line: ReactNode;
  /** The page's address, when it can be copied as Markdown. */
  path?: string;
  parts: DocPart[];
  /** Under the line. */
  under?: ReactNode;
  /** After the parts. */
  children?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-16 xl:grid-cols-[minmax(0,1fr)_10.5rem]">
      <article className="min-w-0">
        <PageTitle
          title={title}
          line={line}
          action={path ? <CopyPage pageUrl={`${SITE_URL}${path}`} markdownPath={`${path}.md`} /> : null}
        >
          {under}
        </PageTitle>
        {parts.map((part) => (
          <section key={part.id} id={part.id} className="mt-14 scroll-mt-24">
            <AnchorHeading
              section={part.id}
              headingClassName="text-[22px] leading-[1.14] font-semibold tracking-[-0.03em] md:text-[26px]"
            >
              {part.title}
            </AnchorHeading>
            <div className={TEXT}>{part.body}</div>
          </section>
        ))}
        {children}
      </article>
      <OnThisPage parts={parts.map((part) => ({ id: part.id, name: part.name ?? part.title }))} />
    </div>
  );
}

/** Lines of a name and what it is, such as what a project needs. */
export function DocRows({ children }: { children: ReactNode }) {
  return <ul className="border-b border-border">{children}</ul>;
}

/** One of them. With an `href` the whole line goes there. */
export function DocRow({ name, href, children }: { name: ReactNode; href?: string; children: ReactNode }) {
  const line = "grid items-baseline gap-x-8 gap-y-1 py-4";
  const what = "text-[15px] leading-normal text-muted-foreground";
  return (
    <li className="border-t border-border">
      {href ? (
        <Link href={href} className={cn(line, "group grid-cols-[minmax(0,1fr)_auto] rounded-sm md:grid-cols-[10rem_minmax(0,1fr)_auto]")}>
          <span className="font-medium">{name}</span>
          <span className={cn(what, "max-md:row-start-2")}>{children}</span>
          <ArrowRight
            aria-hidden="true"
            className="size-4 self-center text-ink-3 transition-[color,transform] duration-150 group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:translate-none"
          />
        </Link>
      ) : (
        <div className={cn(line, "grid-cols-[minmax(0,1fr)] md:grid-cols-[10rem_minmax(0,1fr)]")}>
          <div className="font-medium [&>h3]:tracking-normal">{name}</div>
          <div className={what}>{children}</div>
        </div>
      )}
    </li>
  );
}

/** A small table. The first cell of a row is its name. */
export function DocTable({ columns, rows }: { columns: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[15px] leading-normal">
        <thead className="text-[13px] text-ink-3">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="pr-6 pb-3 font-normal last:pr-0">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="border-b border-border text-muted-foreground">
          {rows.map(([head, ...cells], row) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the rows never change their order.
            <tr key={row} className="border-t border-border align-baseline">
              <th scope="row" className="py-4 pr-6 font-medium text-foreground">
                {head}
              </th>
              {cells.map((cell, column) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: the columns never change their order.
                <td key={column} className="py-4 pr-6 last:pr-0">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Code inside a sentence, for `t.rich`. */
export const code = (chunks: ReactNode) => (
  <code className="rounded bg-foreground/5 px-1.5 py-0.5 font-mono text-[0.8em] text-foreground">{chunks}</code>
);

/** The words that matter most in a sentence, for `t.rich`. */
export const strong = (chunks: ReactNode) => <strong className="font-semibold text-foreground">{chunks}</strong>;
