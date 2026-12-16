import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Field, FieldLabel } from "@/components/ui/field";
import { Rating, RatingItem } from "@/components/ui/rating";

afterEach(cleanup);

describe("Rating", () => {
  test("passes axe, supports half stars, read-only img mode, localized labels, keyboard arrows, and UI SDK agent", async () => {
    const agent = createAgent();

    const { container, getByRole } = render(
      <div>
        <Field>
          <FieldLabel>Motion polish</FieldLabel>
          <Rating defaultValue={3} step={0.5} deselectable />
        </Field>

        <Rating
          value={4.2}
          readOnly
          labels={{ readOnlyLabel: "Average {value} of {max}" }}
        />

        <Rating aria-label="Locked score" defaultValue={2} disabled />
      </div>,
    );

    expect((await axe(container)).violations).toEqual([]);

    const readOnlyImg = getByRole("img", { name: "Average 4.2 of 5" });
    expect(readOnlyImg).toBeTruthy();

    const motionRating = within(getByRole("radiogroup", { name: "Motion polish" }));
    const threeStars = motionRating.getByRole("radio", { name: "3 of 5 stars" });
    expect(threeStars.getAttribute("aria-checked")).toBe("true");

    act(() => {
      threeStars.focus();
    });
    expect(document.activeElement).toBe(threeStars);
    fireEvent.keyDown(threeStars, { key: "ArrowRight" });
    expect(
      motionRating.getByRole("radio", { name: "3.5 of 5 stars" }).getAttribute("aria-checked"),
    ).toBe("true");

    const snap = agent.snapshot();
    const ratingEntry = snap.find(
      (item) => item.component === "rating" && item.label === "Motion polish",
    );
    if (!ratingEntry) throw new Error("Expected Motion polish rating in agent snapshot");

    const res = await act(() =>
      agent.act({ steps: [{ ref: ratingEntry.ref, action: "setValue", args: [4.5] }] }),
    );
    expect(res.ok).toBe(true);
    expect(
      motionRating.getByRole("radio", { name: "4.5 of 5 stars" }).getAttribute("aria-checked"),
    ).toBe("true");

    const lockedEntry = snap.find(
      (item) => item.component === "rating" && item.label === "Locked score",
    );
    const refused = await act(() =>
      agent.act({
        steps: [{ ref: lockedEntry?.ref ?? "Locked score", action: "setValue", args: [5] }],
      }),
    );
    expect(refused.ok).toBe(false);
  });

  test("takes className as a function of its state on every part", () => {
    render(
      <Rating aria-label="Score" max={1} className={() => "fn-root"}>
        <RatingItem className={() => "fn-item"} />
      </Rating>,
    );

    for (const part of ["root", "item"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });
});
