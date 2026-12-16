import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { hasReducedMotionListener, prefersReducedMotion } from "motion/react";
import { MarqueeStrip } from "@/components/micro/marquee-strip";

afterEach(cleanup);

// Motion reads the preference once; pin it for each case and put it back after.
async function withReducedMotion(reduced: boolean, run: () => Promise<void>) {
  const saved = { listener: hasReducedMotionListener.current, reduced: prefersReducedMotion.current };
  hasReducedMotionListener.current = true;
  prefersReducedMotion.current = reduced;
  try {
    await run();
  } finally {
    hasReducedMotionListener.current = saved.listener;
    prefersReducedMotion.current = saved.reduced;
  }
}

const items = ["Build passed", "Latency 38 ms", "Deploy queued"].map((text) => <span key={text}>{text}</span>);

describe("MarqueeStrip", () => {
  test("under reduced motion it is one static list with no pause button, and agents cannot pause it", () =>
    withReducedMotion(true, async () => {
      const agent = createAgent();
      const { container, getByRole, queryByRole } = render(<MarqueeStrip aria-label="Status">{items}</MarqueeStrip>);

      expect((await axe(container)).violations).toEqual([]);
      const root = getByRole("group", { name: "Status" });
      expect(root.hasAttribute("data-still")).toBe(true);
      expect(root.querySelector("[data-marquee-viewport]")).toBe(null);
      expect(root.textContent?.match(/Build passed/g)?.length).toBe(1);
      expect(queryByRole("button")).toBe(null);

      const refused = await act(() => agent.act({ steps: [{ ref: "Status", action: "pause" }] }));
      expect(refused.ok).toBe(false);
    }));

  test("in motion it duplicates an inert copy and pauses on hover, focus, the button, and the agent", () =>
    withReducedMotion(false, async () => {
      const agent = createAgent();
      const pausedChanges: boolean[] = [];
      let view: ReturnType<typeof render> | undefined;
      await act(async () => {
        view = render(
          <MarqueeStrip aria-label="Releases" onPausedChange={(paused) => pausedChanges.push(paused)}>
            {items}
            <a href="#changelog">Changelog</a>
          </MarqueeStrip>,
        );
      });
      if (!view) throw new Error("Expected a render");
      const { container, getByRole } = view;

      expect((await axe(container)).violations).toEqual([]);
      const root = getByRole("group", { name: "Releases" });
      expect(root.hasAttribute("data-still")).toBe(false);
      // Two copies: only the first is in the accessibility tree and tab order.
      expect(root.textContent?.match(/Build passed/g)?.length).toBe(2);
      const copy = root.querySelector("[inert]");
      expect(copy?.getAttribute("aria-hidden")).toBe("true");
      const link = getByRole("link", { name: "Changelog" });

      const viewport = root.querySelector("[data-marquee-viewport]") as HTMLElement;
      fireEvent.pointerEnter(viewport, { pointerType: "mouse" });
      expect(root.hasAttribute("data-held")).toBe(true);
      fireEvent.pointerLeave(viewport, { pointerType: "mouse" });
      expect(root.hasAttribute("data-held")).toBe(false);

      fireEvent.focusIn(link);
      expect(root.hasAttribute("data-held")).toBe(true);
      fireEvent.focusOut(link, { relatedTarget: null });
      expect(root.hasAttribute("data-held")).toBe(false);

      const toggle = getByRole("button", { name: "Pause ticker" });
      act(() => toggle.focus());
      fireEvent.focusIn(toggle);
      fireEvent.pointerEnter(toggle, { pointerType: "mouse" });
      // The button is outside the held area: focusing or hovering it must not
      // hold the strip, or pressing Play would appear to do nothing.
      expect(root.hasAttribute("data-held")).toBe(false);
      fireEvent.click(toggle);
      expect(root.hasAttribute("data-paused")).toBe(true);
      expect(document.activeElement).toBe(toggle);
      expect(toggle.getAttribute("aria-label")).toBe("Play ticker");

      const play = await act(() => agent.act({ steps: [{ ref: "Releases", action: "play" }] }));
      expect(play.ok).toBe(true);
      expect(root.hasAttribute("data-paused")).toBe(false);
      const pause = await act(() => agent.act({ steps: [{ ref: "Releases", action: "pause" }] }));
      expect(pause.ok).toBe(true);
      expect(root.hasAttribute("data-paused")).toBe(true);
      expect(pausedChanges).toEqual([true, false, true]);
    }));

  test("a speed of 0 keeps the strip still", () =>
    withReducedMotion(false, async () => {
      const positionAfterAWhile = async (speed: number) => {
        const { container } = render(<MarqueeStrip speed={speed}>{items}</MarqueeStrip>);
        const track = container.querySelector("[data-marquee-viewport]")?.firstElementChild as HTMLElement;
        const at = () => track.style.transform;
        await act(() => new Promise((resolve) => setTimeout(resolve, 60)));
        const before = at();
        await act(() => new Promise((resolve) => setTimeout(resolve, 60)));
        const moved = at() !== before;
        cleanup();
        return moved;
      };
      expect(await positionAfterAWhile(40)).toBe(true);
      expect(await positionAfterAWhile(0)).toBe(false);
    }));

  test("a speed of 0 shows no pause button, because there is nothing to pause", () =>
    withReducedMotion(false, async () => {
      const { queryByRole, rerender } = render(<MarqueeStrip speed={0}>{items}</MarqueeStrip>);
      expect(queryByRole("button")).toBeNull();
      rerender(<MarqueeStrip speed={40}>{items}</MarqueeStrip>);
      expect(queryByRole("button", { name: "Pause ticker" })).toBeTruthy();
    }));
});
