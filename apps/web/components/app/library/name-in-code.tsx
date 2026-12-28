import { codeName } from "@/lib/library-groups";

/** A component by the name you write in code. The brackets are not read out. */
export function NameInCode({ slug }: { slug: string }) {
  return (
    <>
      <span aria-hidden="true">{"<"}</span>
      {codeName(slug)}
      <span aria-hidden="true">{" />"}</span>
    </>
  );
}
