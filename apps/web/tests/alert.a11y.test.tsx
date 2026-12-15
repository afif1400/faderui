import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { type ReactElement, useState } from "react";
import { Alert, AlertActions, AlertDescription, AlertTitle, type AlertTone } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

afterEach(cleanup);

/** Queries stay inside the test's own tree: UI SDK's announcer is a status region on the same page. */
const show = (ui: ReactElement) => {
  const { container } = render(ui);
  return { container, ...within(container) };
};

describe("Alert", () => {
  test("passes axe and takes the live region role of its tone", async () => {
    const tones: AlertTone[] = ["info", "success", "warning", "destructive"];
    const { container, getAllByRole } = show(
      <div>
        {tones.map((tone) => (
          <Alert key={tone} tone={tone} dismissible>
            <AlertTitle>{`A ${tone} title`}</AlertTitle>
            <AlertDescription>What happened.</AlertDescription>
          </Alert>
        ))}
      </div>,
    );
    expect((await axe(container)).violations).toEqual([]);
    expect(getAllByRole("status").map((el) => el.dataset.tone)).toEqual(["info", "success"]);
    expect(getAllByRole("alert").map((el) => el.dataset.tone)).toEqual(["warning", "destructive"]);
    // The tone is text too, not only a color.
    expect(getAllByRole("alert")[0]?.textContent).toContain("Warning");
  });

  test("dismissing keeps an empty live region, holds focus in place, and can reopen", async () => {
    function Saved() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <Alert dismissible open={open} onOpenChange={setOpen}>
            <AlertTitle>Saved</AlertTitle>
          </Alert>
          <button type="button" onClick={() => setOpen(true)}>
            Show again
          </button>
        </>
      );
    }
    const { getByRole } = show(<Saved />);
    const region = getByRole("status");
    const dismiss = getByRole("button", { name: "Dismiss" });
    dismiss.focus();
    fireEvent.click(dismiss);
    expect(document.activeElement).toBe(region);
    expect(region.hasAttribute("data-closed")).toBe(true);
    await waitFor(() => expect(region.textContent).toBe(""));
    expect(getByRole("status")).toBe(region);

    fireEvent.click(getByRole("button", { name: "Show again" }));
    expect(getByRole("status")).toBe(region);
    expect(region.textContent).toContain("Saved");
    expect(region.hasAttribute("data-open")).toBe(true);
  });

  test("an agent reads the alert, dismisses it, and is refused when it is not dismissible", async () => {
    const agent = createAgent();
    const { getAllByRole } = show(
      <div>
        <Alert tone="warning" dismissible>
          <AlertTitle>Storage is almost full</AlertTitle>
          <AlertDescription>9.4 GB of 10 GB used.</AlertDescription>
        </Alert>
        <Alert tone="destructive">
          <AlertTitle>Payment failed</AlertTitle>
          <AlertActions>
            <Button>Try again</Button>
          </AlertActions>
        </Alert>
      </div>,
    );
    const alerts = () => agent.snapshot().filter((entry) => entry.component === "alert");
    expect(alerts()).toMatchObject([
      {
        label: "Storage is almost full",
        tone: "warning",
        open: true,
        dismissible: true,
        text: ["Storage is almost full", "9.4 GB of 10 GB used."],
        buttons: ["Dismiss"],
      },
      { label: "Payment failed", tone: "destructive", open: true, dismissible: false, buttons: ["Try again"] },
    ]);
    expect(alerts()[0]?.actions).toContain("dismiss");
    const [storage, payment] = alerts();
    if (!storage || !payment) throw new Error("Expected two alerts in the agent snapshot");

    const done = await act(() => agent.act({ steps: [{ ref: storage.ref, action: "dismiss" }] }));
    expect(done.ok).toBe(true);
    await waitFor(() => expect(getAllByRole("alert")[0]?.textContent).toBe(""));
    expect(alerts()[0]).toMatchObject({ ref: storage.ref, open: false });

    const twice = await act(() => agent.act({ steps: [{ ref: storage.ref, action: "dismiss" }] }));
    expect(twice.error?.message).toContain("already dismissed");
    const refused = await act(() => agent.act({ steps: [{ ref: payment.ref, action: "dismiss" }] }));
    expect(refused.error?.message).toContain("cannot be dismissed");
    expect(getAllByRole("alert")[1]?.hasAttribute("data-open")).toBe(true);
  });

  test("the app can keep an alert open", async () => {
    const agent = createAgent();
    const sources: string[] = [];
    const { getByRole } = show(
      <Alert
        dismissible
        onOpenChange={(_open, details) => {
          sources.push(details.source);
          details.cancel();
        }}
      >
        <AlertTitle>Read this first</AlertTitle>
      </Alert>,
    );
    const ref = agent.snapshot().find((entry) => entry.component === "alert")?.ref ?? "";
    await act(() => agent.act({ steps: [{ ref, action: "dismiss" }] }));
    expect(sources).toEqual(["agent"]);
    expect(getByRole("status").hasAttribute("data-open")).toBe(true);
  });
});
