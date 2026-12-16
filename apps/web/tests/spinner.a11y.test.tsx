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

  test("under reduced motion the caps fade in turn and do not move", () => {
    render(<Spinner />);
    const rules = Array.from(document.querySelectorAll("style"), (style) => style.textContent).join("");
    const reduced = rules.match(/prefers-reduced-motion: reduce\)\{\.faderui-spinner-cap\{([^}]*)\}/)?.[1] ?? "";
    const name = reduced.match(/animation-name:([\w-]+)/)?.[1];
    const frames = rules.match(new RegExp(`@keyframes ${name}\\{((?:[^{}]*\\{[^}]*\\})+)\\}`))?.[1] ?? "";
    expect(reduced).toContain("infinite");
    expect(frames).toContain("opacity");
    expect(frames).not.toMatch(/transform|translate|scale|rotate/);
  });
});
