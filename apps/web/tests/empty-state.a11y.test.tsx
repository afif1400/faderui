import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { Inbox } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "@/components/ui/empty-state";

afterEach(cleanup);

function Projects({ locked = false }: { locked?: boolean }) {
  const [projects, setProjects] = useState<string[]>([]);
  if (projects.length > 0) return <p>{projects.join(", ")}</p>;
  return (
    <EmptyState>
      <EmptyStateMedia>
        <Inbox />
      </EmptyStateMedia>
      <EmptyStateTitle>No projects yet</EmptyStateTitle>
      <EmptyStateDescription>Start a new one to see it here.</EmptyStateDescription>
      <EmptyStateActions>
        <Button onClick={() => setProjects(["Atlas"])}>New project</Button>
        <Button variant="outline" disabled={locked} onClick={() => setProjects(["Beacon", "Harbor"])}>
          Import
        </Button>
        <a href="#help">Read the guide</a>
      </EmptyStateActions>
    </EmptyState>
  );
}

describe("Empty State", () => {
  test("passes axe, names itself with a heading and keeps the picture out of the way", async () => {
    const { container, getByRole, queryByRole } = render(
      <EmptyState>
        <EmptyStateMedia tile={false}>
          <img src="/empty.png" alt="" />
        </EmptyStateMedia>
        <EmptyStateTitle level={2}>Nothing found</EmptyStateTitle>
        <EmptyStateDescription>Try another word.</EmptyStateDescription>
      </EmptyState>,
    );
    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("heading", { level: 2, name: "Nothing found" })).toBeDefined();
    expect(queryByRole("img")).toBeNull();

    cleanup();
    const full = render(<Projects />);
    expect((await axe(full.container)).violations).toEqual([]);
    expect(full.getByRole("heading", { level: 3, name: "No projects yet" })).toBeDefined();
  });

  test("its actions are ordinary buttons and links for a keyboard", () => {
    const { container, getByRole } = render(<Projects />);
    const create = getByRole("button", { name: "New project" });
    create.focus();
    expect(document.activeElement).toBe(create);
    expect(getByRole("link", { name: "Read the guide" }).getAttribute("href")).toBe("#help");
    fireEvent.click(create);
    expect(container.textContent).toBe("Atlas");
  });

  test("an agent reads what it says and presses an action by name", async () => {
    const agent = createAgent();
    const { container } = render(<Projects />);
    const entry = agent.snapshot().find((item) => item.component === "empty-state");
    expect(entry).toMatchObject({
      label: "No projects yet",
      text: ["No projects yet", "Start a new one to see it here."],
      actions: ["run"],
    });
    expect(entry?.items?.map((item) => item.label)).toEqual(["New project", "Import", "Read the guide"]);

    const run = await act(() => agent.act({ steps: [{ ref: "No projects yet", action: "run", args: ["Import"] }] }));
    expect(run.ok).toBe(true);
    expect(container.textContent).toBe("Beacon, Harbor");
  });

  test("an agent is refused an action that is off or not there", async () => {
    const agent = createAgent();
    const { container } = render(<Projects locked />);
    const off = await act(() => agent.act({ steps: [{ ref: "No projects yet", action: "run", args: ["Import"] }] }));
    expect(off.error?.message).toContain("is not available now");
    const unknown = await act(() => agent.act({ steps: [{ ref: "No projects yet", action: "run", args: ["Delete"] }] }));
    expect(unknown.ok).toBe(false);
    expect(unknown.error?.message).toContain("New project");
    expect(container.textContent).toContain("No projects yet");
  });
});
