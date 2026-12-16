import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { Separator } from "@/components/ui/separator";

afterEach(cleanup);

describe("Separator", () => {
  test("passes axe and exposes semantic orientation and decorative mode", async () => {
    const { container, getAllByRole } = render(
      <div>
        <div>Section one</div>
        <Separator />
        <div>Section two</div>
        <div className="flex items-center">
          <span>Left</span>
          <Separator orientation="vertical" tone="strong" />
          <span>Right</span>
        </div>
        <Separator decorative />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const separators = getAllByRole("separator");
    expect(separators).toHaveLength(2);
    expect(separators[0]?.getAttribute("data-orientation")).toBe("horizontal");
    expect(separators[1]?.getAttribute("aria-orientation")).toBe("vertical");
    expect(separators[1]?.getAttribute("data-orientation")).toBe("vertical");

    const decorative = container.querySelector('[role="none"]');
    expect(decorative).toBeTruthy();
    expect(decorative?.getAttribute("aria-orientation")).toBeNull();
    expect(decorative?.getAttribute("tabindex")).toBeNull();
  });

  test("takes className as a string or as a function of its state", () => {
    const { container } = render(
      <div>
        <Separator className="from-string" />
        <Separator orientation="vertical" className={(state) => `from-function-${state.orientation}`} />
      </div>,
    );

    expect(container.querySelector(".from-string")?.className).toContain("shrink-0");
    expect(container.querySelector(".from-function-vertical")?.className).toContain("shrink-0");
  });
});
