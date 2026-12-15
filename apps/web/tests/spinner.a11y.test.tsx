import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Spinner } from "@/components/ui/spinner";
import { LocaleProvider } from "@/lib/i18n";

afterEach(cleanup);

describe("Spinner", () => {
  test("passes axe and is a status whose label is read, shown or not", async () => {
    const { container, getByText, getAllByRole } = render(
      <div>
        <Spinner />
        <Spinner size="sm" label="Saving draft" showLabel />
        <LocaleProvider locale="de" messages={{ spinner: { label: "Wird geladen" } }}>
          <Spinner size="lg" />
        </LocaleProvider>
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);
    expect(getAllByRole("status").map((status) => status.textContent)).toEqual([
      "Loading",
      "Saving draft",
      "Wird geladen",
    ]);
    expect(getByText("Loading").className).toContain("sr-only");
    expect(getByText("Saving draft").className).not.toContain("sr-only");
  });

  test("an agent reads that something is pending, and what, until the spinner leaves", () => {
    const agent = createAgent();
    const { unmount } = render(<Spinner label="Loading orders" />);
    const read = () => agent.snapshot().filter((item) => item.component === "spinner" && !item.offPage);

    expect(read()).toEqual([
      { ref: expect.any(String), component: "spinner", label: "Loading orders", pending: true, actions: [] },
    ]);
    unmount();
    expect(read()).toEqual([]);
  });

  test("the caps stand at three levels under reduced motion", () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      ...original.call(window, query),
      matches: query.includes("reduce"),
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as typeof window.matchMedia;
    try {
      const { container } = render(<Spinner />);
      const caps = [...container.querySelectorAll<HTMLElement>(".faderui-spinner-cap")];
      expect(new Set(caps.map((cap) => cap.style.transform)).size).toBe(3);
    } finally {
      window.matchMedia = original;
    }
    const rules = Array.from(document.querySelectorAll("style"), (style) => style.textContent).join("");
    expect(rules).toMatch(/prefers-reduced-motion: reduce\)\{\.faderui-spinner-cap\{animation:none/);
  });
});
