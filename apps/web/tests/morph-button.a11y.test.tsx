import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { MorphButton } from "@/components/micro/morph-button";

afterEach(cleanup);

function deferred() {
  let resolve: () => void = () => {};
  let reject: (err: Error) => void = () => {};
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("MorphButton", () => {
  test("passes axe, runs idle -> loading -> success, announces it, and keeps focus on the button", async () => {
    let pending = deferred();
    let runs = 0;
    const { container, getByRole } = render(
      <MorphButton
        resetMs={0}
        onAction={() => {
          runs += 1;
          return pending.promise;
        }}
      >
        Publish
      </MorphButton>,
    );

    expect((await axe(container)).violations).toEqual([]);
    const button = getByRole("button", { name: "Publish" });
    button.focus();

    // Every face is centred in the pill and an unseen copy sets the width, so
    // a label on its way out is never pushed to one edge.
    const pill = button.querySelector('span[aria-hidden="true"]') as HTMLElement;
    expect((pill.firstElementChild as HTMLElement).className).toContain("invisible");
    expect(pill.firstElementChild?.textContent).toBe("Publish");
    const face = pill.lastElementChild?.firstElementChild as HTMLElement;
    expect(face.textContent).toBe("Publish");
    expect(face.className).toContain("left-1/2");
    expect(face.className).toContain("-translate-x-1/2");
    expect(pill.className).not.toContain("transition-[background-color,border-color,color]");

    fireEvent.click(button);
    expect(button.getAttribute("data-status")).toBe("loading");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(document.activeElement).toBe(button);
    expect(container.querySelector("[data-morph-status]")?.textContent).toBe("Saving");

    // A second press while loading is ignored, not queued.
    fireEvent.click(button);
    expect(runs).toBe(1);

    await act(async () => pending.resolve());
    await waitFor(() => expect(button.getAttribute("data-status")).toBe("success"));
    expect(container.querySelector("[data-morph-status]")?.textContent).toBe("Saved");
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute("aria-disabled")).toBe(null);
    expect((await axe(container)).violations).toEqual([]);

    // A rejected action shows the error state.
    pending = deferred();
    fireEvent.click(button);
    await act(async () => pending.reject(new Error("Network down")));
    await waitFor(() => expect(button.getAttribute("data-status")).toBe("error"));
    expect(container.querySelector("[data-morph-status]")?.textContent).toBe("Failed, try again");
    expect(document.activeElement).toBe(button);
  });

  test("agent run and reset share the press rules and refuse while disabled or loading", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
    const agent = createAgent();
    const pending = deferred();
    let runs = 0;
    const { getByRole } = render(
      <div>
        <MorphButton resetMs={0} onAction={() => { runs += 1; return pending.promise; }}>
          Deploy
        </MorphButton>
        <MorphButton disabled labels={{ action: "Frozen release" }} onAction={() => { runs += 100; }} />
      </div>,
    );

    const deploy = getByRole("button", { name: "Deploy" });
    const ref = agent.snapshot().find((entry) => entry.component === "morph-button" && entry.label === "Deploy")?.ref;
    if (!ref) throw new Error("Expected Deploy in the agent snapshot");
    // A person's press starts the run; an agent may not start a second one or reset mid-run.
    fireEvent.click(deploy);
    expect(deploy.getAttribute("data-status")).toBe("loading");
    const again = await agent.act({ steps: [{ ref, action: "run" }] });
    expect(again.ok).toBe(false);
    const resetWhileLoading = await agent.act({ steps: [{ ref, action: "reset" }] });
    expect(resetWhileLoading.ok).toBe(false);
    pending.resolve();
    await waitFor(() => expect(deploy.getAttribute("data-status")).toBe("success"));
    expect(runs).toBe(1);

    const reset = await agent.act({ steps: [{ ref, action: "reset" }] });
    expect(reset.ok).toBe(true);
    expect(deploy.getAttribute("data-status")).toBe("idle");

    // The bridge waits for the component's work, so the run ends in success.
    const run = await agent.act({ steps: [{ ref, action: "run" }] });
    expect(run.ok).toBe(true);
    expect(deploy.getAttribute("data-status")).toBe("success");
    expect(runs).toBe(2);

    const locked = getByRole("button", { name: "Frozen release" });
    expect(locked.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(locked);
    const refused = await agent.act({ steps: [{ ref: "Frozen release", action: "run" }] });
    expect(refused.ok).toBe(false);
    expect(runs).toBe(2);
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  test("keeps an app's own aria-labelledby", () => {
    const { getByRole } = render(
      <div>
        <h2 id="billing-heading">Save billing details</h2>
        <MorphButton aria-labelledby="billing-heading">Save</MorphButton>
      </div>,
    );
    expect(getByRole("button", { name: "Save billing details" }).textContent).toContain("Save");
  });
});
