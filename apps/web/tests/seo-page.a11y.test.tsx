import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { SeoPage } from "@/components/app/docs/seo-page";
import type { SeoPage as SeoPageData } from "@/lib/seo-pages/types";
import { withIntl } from "./intl";

afterEach(cleanup);

const FIXTURE: SeoPageData = {
  slug: "motion-guide-fixture",
  title: "Motion Guide Fixture",
  description: "Fixture page covering heading outline, table accessibility and FAQ rendering.",
  heading: "Motion Guide Fixture",
  intro: "A guide fixture for verifying heading hierarchy, tables and FAQ structure.",
  sections: [
    {
      heading: "Timing comparison",
      paragraphs: ["Pick durations based on interaction frequency."],
      table: {
        columns: ["Control", "Duration"],
        rows: [
          ["Button press", "120ms"],
          ["Menu exit", "140ms"],
        ],
      },
    },
  ],
  faq: [
    {
      question: "Does it respect reduced motion?",
      answer: "Yes. Spatial travel drops out while state feedback stays clear.",
    },
  ],
  components: [],
  publishedAt: "2026-12-10",
  updatedAt: "2026-12-10",
};

test("guide page exposes one heading outline, labelled tables and an FAQ list", async () => {
  const { container, getAllByRole, getByRole } = render(withIntl(<SeoPage kind="guides" page={FIXTURE} />));
  const tables = FIXTURE.sections.flatMap((section) => (section.table ? [section.table] : []));

  expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
  expect(getByRole("heading", { level: 1 }).textContent).toBe(FIXTURE.heading);
  expect(getAllByRole("table")).toHaveLength(tables.length);
  expect(getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(
    tables.flatMap((table) => table.columns),
  );
  expect(getAllByRole("rowheader").map((cell) => cell.textContent)).toEqual(
    tables.flatMap((table) => table.rows.map(([head]) => head)),
  );
  expect(getByRole("heading", { level: 2, name: "FAQ" })).toBeTruthy();
  expect((await axe(container)).violations).toEqual([]);
});
