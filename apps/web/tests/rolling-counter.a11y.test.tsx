import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { RollingCounter } from "@/components/micro/rolling-counter";

afterEach(cleanup);

describe("RollingCounter", () => {
  test("passes axe and updates formatted value cleanly", async () => {
    const { container, rerender } = render(
      <RollingCounter value={42} prefix="$" suffix=" USD" />,
    );

    expect((await axe(container)).violations).toEqual([]);
    expect(container.textContent).toContain("$42 USD");

    rerender(
      <RollingCounter
        value={1248}
        prefix="$"
        format={(num) => num.toLocaleString("en-US")}
      />,
    );

    expect(container.textContent).toContain("$1,248");
    expect((await axe(container)).violations).toEqual([]);
  });
});
