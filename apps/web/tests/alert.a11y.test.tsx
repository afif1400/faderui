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
    // Its own button is all there is to do on the fixed one.
    expect(alerts()[1]?.actions).toEqual(["press"]);
    const [storage, payment] = alerts();
    if (!storage || !payment) throw new Error("Expected two alerts in the agent snapshot");

    const done = await act(() => agent.act({ steps: [{ ref: storage.ref, action: "dismiss" }] }));
    expect(done.ok).toBe(true);
    await waitFor(() => expect(getAllByRole("alert")[0]?.textContent).toBe(""));
    // Closed, it is only there to read: no dismissal is offered or taken.
    expect(alerts()).toHaveLength(2);
    expect(alerts()[0]).toMatchObject({ tone: "warning", open: false, actions: [] });
    for (const ref of [storage.ref, alerts()[0]?.ref ?? ""]) {
      const twice = await act(() => agent.act({ steps: [{ ref, action: "dismiss" }] }));
      expect(twice.ok).toBe(false);
    }
    const refused = await act(() => agent.act({ steps: [{ ref: payment.ref, action: "dismiss" }] }));
    expect(refused.error?.message).toContain("takes no dismiss now");
    expect(getAllByRole("alert")[1]?.hasAttribute("data-open")).toBe(true);
  });

  test("becoming dismissible in place keeps the element and only then offers an agent the dismissal", async () => {
    const agent = createAgent();
    const ui = (done: boolean) => (
      <Alert tone={done ? "success" : "info"} dismissible={done}>
        <AlertTitle>{done ? "Upload finished" : "Uploading"}</AlertTitle>
      </Alert>
    );
    const { container, rerender } = render(ui(false));
    const alerts = () => agent.snapshot().filter((entry) => entry.component === "alert" && !entry.offPage);
    const region = within(container).getByRole("status");
    expect(alerts()).toHaveLength(1);
    expect(alerts()[0]).toMatchObject({ label: "Uploading", open: true, dismissible: false, actions: [] });

    rerender(ui(true));
    expect(within(container).getByRole("status")).toBe(region);
    expect(alerts()).toHaveLength(1);
    expect(alerts()[0]).toMatchObject({ label: "Upload finished", tone: "success", dismissible: true });
    expect(alerts()[0]?.actions).toContain("dismiss");
    const done = await act(() => agent.act({ steps: [{ ref: "Upload finished", action: "dismiss" }] }));
    expect(done.ok).toBe(true);
    expect(region.hasAttribute("data-closed")).toBe(true);

    // Dismissed stays dismissed when it stops being dismissible.
    rerender(ui(false));
    expect(alerts()).toHaveLength(1);
    expect(alerts()[0]).toMatchObject({ open: false, dismissible: false, actions: [] });
  });

  test("an agent is offered the dismissal again when the app reopens the alert", async () => {
    const agent = createAgent();
    const ui = (open: boolean) => (
      <Alert dismissible open={open}>
        <AlertTitle>Saved</AlertTitle>
      </Alert>
    );
    const { rerender } = render(ui(false));
    const alerts = () => agent.snapshot().filter((entry) => entry.component === "alert" && !entry.offPage);
    expect(alerts()).toHaveLength(1);
    expect(alerts()[0]).toMatchObject({ open: false, actions: [] });

    rerender(ui(true));
    expect(alerts()).toHaveLength(1);
    expect(alerts()[0]).toMatchObject({ label: "Saved", open: true });
    expect(alerts()[0]?.actions).toContain("dismiss");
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
