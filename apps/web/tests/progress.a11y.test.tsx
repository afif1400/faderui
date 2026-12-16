import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@/components/ui/progress";

afterEach(cleanup);

describe("Progress", () => {
  test("passes axe and exposes determinate, complete, and indeterminate states", async () => {
    const { container, getByRole, rerender } = render(
      <Progress value={60} variant="accent">
        <ProgressLabel>Uploading assets</ProgressLabel>
        <ProgressValue />
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>,
    );

    expect((await axe(container)).violations).toEqual([]);
    const bar = getByRole("progressbar", { name: "Uploading assets" });
    expect(bar.getAttribute("aria-valuenow")).toBe("60");
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(bar.hasAttribute("data-progressing")).toBe(true);
    expect(container.querySelector('[data-slot="progress-value"]')?.textContent).toBe("60%");

    rerender(
      <Progress value={100} variant="success">
        <ProgressLabel>Uploading assets</ProgressLabel>
        <ProgressValue />
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>,
    );
    expect(bar.hasAttribute("data-complete")).toBe(true);
    expect(bar.getAttribute("aria-valuenow")).toBe("100");

    rerender(
      <Progress value={null} variant="primary">
        <ProgressLabel>Connecting</ProgressLabel>
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>,
    );
    expect((await axe(container)).violations).toEqual([]);
    const indeterminateBar = getByRole("progressbar", { name: "Connecting" });
    expect(indeterminateBar.hasAttribute("data-indeterminate")).toBe(true);
    expect(indeterminateBar.getAttribute("aria-valuenow")).toBeNull();
  });

  test("takes className as a function of its state on every part", () => {
    render(
      <Progress value={40} className={() => "fn-root"}>
        <ProgressLabel className={() => "fn-label"}>Uploading</ProgressLabel>
        <ProgressValue className={() => "fn-value"} />
        <ProgressTrack className={() => "fn-track"}>
          <ProgressIndicator className={() => "fn-indicator"} />
        </ProgressTrack>
      </Progress>,
    );

    for (const part of ["root", "label", "value", "track", "indicator"]) {
      expect(document.querySelector(`.fn-${part}`), part).toBeTruthy();
    }
  });
});
