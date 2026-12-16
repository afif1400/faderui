import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import {
  Pagination,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

afterEach(cleanup);

describe("Pagination", () => {
  test("passes axe, navigates pages and disabled boundaries, and works via UI SDK agent", async () => {
    const agent = createAgent();
    const pages: number[] = [];

    const { container, getByRole } = render(
      <div>
        <Pagination pageCount={10} defaultPage={1} onPageChange={(p) => pages.push(p)}>
          <PaginationList>
            {({ items }) => (
              <>
                <PaginationItem>
                  <PaginationFirst />
                </PaginationItem>
                <PaginationItem>
                  <PaginationPrevious />
                </PaginationItem>
                {items.map((item) => (
                  <PaginationItem key={item}>
                    {typeof item === "number" ? (
                      <PaginationLink page={item} />
                    ) : (
                      <PaginationEllipsis />
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext />
                </PaginationItem>
                <PaginationItem>
                  <PaginationLast />
                </PaginationItem>
              </>
            )}
          </PaginationList>
        </Pagination>

        <Pagination pageCount={5} disabled aria-label="Locked pagination">
          <PaginationList>
            {({ items }) => (
              <>
                <PaginationItem>
                  <PaginationPrevious />
                </PaginationItem>
                {items.map((item) => (
                  <PaginationItem key={item}>
                    {typeof item === "number" ? (
                      <PaginationLink page={item} />
                    ) : (
                      <PaginationEllipsis />
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext />
                </PaginationItem>
              </>
            )}
          </PaginationList>
        </Pagination>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const primaryNav = getByRole("navigation", { name: "Pagination" });
    const prev = within(primaryNav).getByRole("button", { name: "Previous" });
    const next = within(primaryNav).getByRole("button", { name: "Next" });
    const page1 = within(primaryNav).getByRole("button", { name: "1" });
    expect(page1.getAttribute("aria-current")).toBe("page");
    expect(prev.getAttribute("aria-disabled")).toBe("true");

    // Pressing Previous on page 1 does nothing
    fireEvent.click(prev);
    expect(pages).toEqual([]);

    // Pressing Next advances to page 2
    fireEvent.click(next);
    expect(pages).toEqual([2]);
    expect(within(primaryNav).getByRole("button", { name: "2" }).getAttribute("aria-current")).toBe(
      "page",
    );

    // Agent snapshot & act
    const snap = agent.snapshot();
    const entry = snap.find(
      (item) => item.component === "pagination" && item.label === "Pagination",
    );
    if (!entry) throw new Error("Expected Pagination in agent snapshot");

    const setRes = await act(() =>
      agent.act({ steps: [{ ref: entry.ref, action: "setPage", args: [8] }] }),
    );
    expect(setRes.ok).toBe(true);
    expect(within(primaryNav).getByRole("button", { name: "8" }).getAttribute("aria-current")).toBe(
      "page",
    );

    // Disabled pagination refuses agent action
    const lockedEntry = snap.find(
      (item) => item.component === "pagination" && item.label === "Locked pagination",
    );
    if (lockedEntry) {
      const refused = await act(() =>
        agent.act({ steps: [{ ref: lockedEntry.ref, action: "setPage", args: [3] }] }),
      );
      expect(refused.ok).toBe(false);
    }
  });

  test("takes className as a function of its state on every part", () => {
    render(
      <Pagination pageCount={9} defaultPage={5} className={() => "fn-root"}>
        <PaginationList className={() => "fn-list"}>
          <PaginationItem className={() => "fn-item"}>
            <PaginationFirst className={() => "fn-first"} />
            <PaginationPrevious className={() => "fn-previous"} />
            <PaginationLink page={5} className={() => "fn-link"} />
            <PaginationEllipsis className={() => "fn-ellipsis"} />
            <PaginationNext className={() => "fn-next"} />
            <PaginationLast className={() => "fn-last"} />
          </PaginationItem>
        </PaginationList>
      </Pagination>,
    );

    for (const part of ["root", "list", "item", "first", "previous", "link", "ellipsis", "next", "last"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });
});
