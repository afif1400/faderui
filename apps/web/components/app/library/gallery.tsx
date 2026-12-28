import { Cell } from "@/components/app/library/cell";
import { groupItems, type LibraryGroup } from "@/lib/library-groups";
import type { ComponentEntry } from "@/lib/registry";
import { cn } from "@/lib/utils";

/** Cells of one size with a hairline between them, and none around them. */
export function Sheet({ category, items, notOnPhone = [], className }: {
  category: string;
  items: ComponentEntry[];
  /** Slugs left out where the sheet is one cell wide. */
  notOnPhone?: string[];
  className?: string;
}) {
  return (
    // Clipped, not hidden: a hidden box still moves by that pixel when the keyboard reaches its last column.
    <div className="overflow-clip border-y border-border">
      <ul className={cn("-mr-px -mb-px grid grid-flow-dense grid-cols-2", className)}>
        {items.map((item) => (
          <Cell
            key={item.slug}
            category={category}
            item={item}
            className={notOnPhone.includes(item.slug) ? "max-md:hidden" : undefined}
          />
        ))}
      </ul>
    </div>
  );
}

/** The name of a group with how many it holds. A page of one group is named by its own title. */
export function GroupTitle({ group, alone }: { group: LibraryGroup; alone?: boolean }) {
  return (
    <h2
      id={`${group.id}-title`}
      className={cn("flex items-baseline gap-2.5 pb-5 text-[22px] font-semibold tracking-[-0.03em]", alone && "sr-only")}
    >
      {group.name}
      <span className="text-[15px] font-normal tracking-normal text-ink-3 tabular-nums">{group.slugs.length}</span>
    </h2>
  );
}

/** Every component of a page, group by group, each one at work in a cell of the same size. */
export function Gallery({ groups }: { groups: LibraryGroup[] }) {
  return groups.map((group) => (
    <section
      key={group.id}
      id={group.id}
      aria-labelledby={`${group.id}-title`}
      className="scroll-mt-16 pt-14 first:pt-10 lg:scroll-mt-8"
    >
      <GroupTitle group={group} alone={groups.length === 1} />
      <Sheet category={group.category} items={groupItems(group)} className="xl:grid-cols-3" />
    </section>
  ));
}
