import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { renderToString } from "react-dom/server";
import { CodeBlock, type CodeBlockFile } from "@/components/ui/code-block";
import { useHighlightedCode } from "@/lib/hooks/use-highlighted-code";

const LONG = Array.from({ length: 20 }, (_, index) => `const line${index + 1} = ${index + 1};`).join("\n");
const files = [
  { name: "app.tsx", language: "tsx", code: LONG, highlightLines: [2, 3] },
  { name: "app.css", language: "css", code: ".app { gap: 1rem; }\n" },
];

let written: string[] = [];
const clipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
function setClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
}

beforeEach(() => {
  written = [];
  setClipboard(async (text) => {
    written.push(text);
  });
});

afterEach(() => {
  cleanup();
  if (clipboard) Object.defineProperty(navigator, "clipboard", clipboard);
  else Reflect.deleteProperty(navigator, "clipboard");
});

const entryOf = (agent: ReturnType<typeof createAgent>) => {
  const entry = agent.snapshot().find((item) => item.component === "code-block");
  if (!entry) throw new Error("Expected a code-block entry in the agent snapshot");
  return entry;
};

describe("CodeBlock", () => {
  test("passes axe, switches file with the arrow keys, and unfolds a long file", async () => {
    const { container, getByRole, queryByRole } = render(<CodeBlock files={files} lineNumbers />);
    expect((await axe(container)).violations).toEqual([]);

    const unfold = getByRole("button", { name: "Show all 20 lines" });
    expect(unfold.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById(unfold.getAttribute("aria-controls") ?? "")).not.toBeNull();
    fireEvent.click(unfold);
    expect(getByRole("button", { name: "Show less" }).getAttribute("aria-expanded")).toBe("true");
    expect((await axe(container)).violations).toEqual([]);

    const tab = getByRole("tab", { name: "app.tsx" });
    tab.focus();
    fireEvent.keyDown(tab, { key: "ArrowRight" });
    expect(getByRole("tab", { name: "app.css" }).getAttribute("aria-selected")).toBe("true");
    expect(getByRole("group", { name: "app.css code" }).textContent).toContain(".app { gap: 1rem; }");
    expect(getByRole("group", { name: "app.css code" }).tabIndex).toBe(0);
    // The short file has nothing to fold, so its button leaves the tab order.
    expect(queryByRole("button", { name: "Show less" })?.closest("[inert]")).not.toBeNull();
  });

  test("one file shows its name with no tabs, and highlighted content replaces the plain text", () => {
    const { container, queryByRole } = render(
      <CodeBlock files={[{ name: "bash", code: "bun dev", highlighted: <b>bun dev</b> }]} />,
    );
    expect(queryByRole("tab")).toBeNull();
    expect(container.querySelector("figure")?.getAttribute("aria-label")).toBe("bash");
    expect(container.querySelector("code b")?.textContent).toBe("bun dev");
  });

  test("useHighlightedCode colors known languages, keeps every character, and leaves the rest alone", async () => {
    const agent = createAgent();
    const sources: CodeBlockFile[] = [
      { name: "app.tsx", language: "tsx", code: 'const a = "b";\n\n// Done\nexport default a;\n' },
      { name: "notes", language: "no-such-language", code: "plain words" },
      { name: "own", language: "tsx", code: "const c = 1;", highlighted: <b>const c = 1;</b> },
    ];
    function Highlighted() {
      return <CodeBlock files={useHighlightedCode(sources)} lineNumbers />;
    }
    // The server sends plain text, which is also what a browser starts from.
    const server = document.createElement("div");
    server.innerHTML = renderToString(<Highlighted />);
    expect(server.querySelector("code")?.childElementCount).toBe(0);

    const { container, getByRole } = render(<Highlighted />);
    const code = () => container.querySelector("code");
    await waitFor(() => expect(code()?.childElementCount).toBeGreaterThan(3));
    expect(code()?.textContent).toBe(server.querySelector("code")?.textContent ?? "");
    expect((await axe(container)).violations).toEqual([]);
    expect(entryOf(agent)).toMatchObject({ value: "app.tsx", language: "tsx", lines: 4, code: sources[0]?.code });

    fireEvent.click(getByRole("tab", { name: "notes" }));
    expect(getByRole("group", { name: "notes code" }).querySelector("code")?.innerHTML).toBe("plain words");
    fireEvent.click(getByRole("tab", { name: "own" }));
    expect(getByRole("group", { name: "own code" }).querySelector("code")?.innerHTML).toBe("<b>const c = 1;</b>");
  });

  test("an agent reads the code, switches file, unfolds, and is refused what does not apply", async () => {
    const agent = createAgent();
    const { getByRole, container } = render(<CodeBlock files={files} />);
    expect(entryOf(agent)).toMatchObject({
      label: "app.tsx, app.css",
      value: "app.tsx",
      language: "tsx",
      lines: 20,
      expanded: false,
      copied: false,
      code: LONG,
      items: [
        { value: "app.tsx", label: "app.tsx" },
        { value: "app.css", label: "app.css" },
      ],
      actions: ["setValue", "copy", "expand", "collapse"],
    });
    const { ref } = entryOf(agent);

    const opened = await act(() => agent.act({ steps: [{ ref, action: "expand" }] }));
    expect(opened.ok).toBe(true);
    expect(getByRole("button", { name: "Show less" }).getAttribute("aria-expanded")).toBe("true");

    const switched = await act(() => agent.act({ steps: [{ ref, action: "setValue", args: ["app.css"] }] }));
    expect(switched.ok).toBe(true);
    expect(getByRole("tab", { name: "app.css" }).getAttribute("aria-selected")).toBe("true");
    expect(entryOf(agent)).toMatchObject({ value: "app.css", language: "css", lines: 1 });

    const tooShort = await act(() => agent.act({ steps: [{ ref, action: "expand" }] }));
    expect(tooShort.ok).toBe(false);
    // Looking for the unknown name, the bridge opens the other tab and goes
    // back; React must flush between the two, as it does outside act().
    const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    env.IS_REACT_ACT_ENVIRONMENT = false;
    const unknown = await agent.act({ steps: [{ ref, action: "setValue", args: ["nope.ts"] }] });
    env.IS_REACT_ACT_ENVIRONMENT = true;
    expect(unknown.error?.message).toContain("Its items: app.tsx, app.css.");
    expect(within(container).getByRole("tab", { name: "app.css" }).getAttribute("aria-selected")).toBe("true");
  });

  test("copying writes the shown file for a person and an agent, and a refused clipboard says so", async () => {
    const agent = createAgent();
    const copied: string[] = [];
    const { container, getByRole } = render(
      <CodeBlock files={files} defaultValue="app.css" resetMs={0} onCopy={(_code, name) => copied.push(name)} />,
    );
    const { ref } = entryOf(agent);
    const result = await act(() => agent.act({ steps: [{ ref, action: "copy" }] }));
    expect(result.ok).toBe(true);
    expect(written).toEqual([".app { gap: 1rem; }\n"]);
    expect(copied).toEqual(["app.css"]);
    expect(entryOf(agent).copied).toBe(true);
    expect(container.querySelector("[data-copied]")).not.toBeNull();

    // Another file has not been copied yet.
    fireEvent.click(getByRole("tab", { name: "app.tsx" }));
    expect(container.querySelector("[data-copied]")).toBeNull();

    setClipboard(() => Promise.reject(new Error("denied")));
    const refused = await act(() => agent.act({ steps: [{ ref, action: "copy" }] }));
    expect(refused.ok).toBe(false);
    expect(entryOf(agent).copied).toBe(false);
    await act(async () => {
      fireEvent.click(getByRole("button", { name: "Copy code" }));
    });
    expect(container.querySelector("[aria-live]")?.textContent).toBe("Could not copy the code");
  });

  test("the app can refuse an agent's switch", async () => {
    const agent = createAgent();
    const { getByRole } = render(
      <CodeBlock
        files={files}
        onValueChange={(_next, details) => {
          if (details.source === "agent") details.cancel();
        }}
      />,
    );
    const { ref } = entryOf(agent);
    const result = await act(() => agent.act({ steps: [{ ref, action: "setValue", args: ["app.css"] }] }));
    expect(result.ok).toBe(false);
    expect(getByRole("tab", { name: "app.tsx" }).getAttribute("aria-selected")).toBe("true");
  });
});
