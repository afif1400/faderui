import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { SpotlightCard } from "@/components/micro/spotlight-card";
import { Button } from "@/components/ui/button";

afterEach(cleanup);

describe("SpotlightCard", () => {
  test("passes axe and keeps inner interactive controls accessible", async () => {
    let clicked = false;
    const { container, getByRole } = render(
      <SpotlightCard tone="accent">
        <h3>Highlight card</h3>
        <Button onClick={() => { clicked = true; }}>Open card</Button>
      </SpotlightCard>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const btn = getByRole("button", { name: "Open card" });
    fireEvent.click(btn);
    expect(clicked).toBe(true);
  });
});
