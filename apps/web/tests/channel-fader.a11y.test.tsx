import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { useState } from "react";
import { ChannelFader, ChannelFaderGroup } from "@/components/ui/channel-fader";

afterEach(cleanup);

const desk = (
  <ChannelFaderGroup aria-label="Band">
    <ChannelFader name="Kick" defaultLevel={-4} meter={0.5} />
    <ChannelFader name="Bass" defaultLevel={-3} meter={0.2} />
    <ChannelFader name="Vocal" meter={0} />
  </ChannelFaderGroup>
);

describe("ChannelFader", () => {
  test("passes axe and moves the level with the vertical slider keys", async () => {
    const levels: number[] = [];
    const { container, getByRole } = render(
      <ChannelFaderGroup>
        <ChannelFader name="Kick" defaultLevel={-4} meter={0.5} onLevelChange={(level) => levels.push(level)} />
      </ChannelFaderGroup>,
    );
    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("group", { name: "Mixer" })).toBeTruthy();
    expect(getByRole("group", { name: "Kick" })).toBeTruthy();

    const fader = getByRole("slider", { name: "Kick" });
    expect(fader.getAttribute("aria-orientation")).toBe("vertical");
    expect(fader.getAttribute("aria-valuenow")).toBe("-4");
    expect(fader.getAttribute("aria-valuemin")).toBe("-60");
    expect(fader.getAttribute("aria-valuemax")).toBe("6");
    expect(fader.getAttribute("aria-valuetext")).toBe("-4.0 dB");

    fireEvent.keyDown(fader, { key: "ArrowUp" });
    expect(fader.getAttribute("aria-valuenow")).toBe("-3.5");
    // A large step stops at unity on the way past.
    fireEvent.keyDown(fader, { key: "PageUp" });
    expect(fader.getAttribute("aria-valuenow")).toBe("0");
    expect(fader.getAttribute("aria-valuetext")).toBe("0.0 dB");
    fireEvent.keyDown(fader, { key: "PageUp" });
    expect(fader.getAttribute("aria-valuenow")).toBe("6");
    fireEvent.keyDown(fader, { key: "Home" });
    expect(fader.getAttribute("aria-valuenow")).toBe("-60");
    expect(fader.getAttribute("aria-valuetext")).toBe("Silent");
    expect(levels).toEqual([-3.5, 0, 6, -60]);

    const meter = getByRole("meter", { name: "Signal Kick" });
    expect(meter.getAttribute("aria-valuetext")).toBe("Peak -6.0 dB");
  });

  test("mute latches and solo silences the rest of the desk", () => {
    const { getByRole } = render(desk);
    const mute = getByRole("button", { name: "Mute Kick" });
    const solo = getByRole("button", { name: "Solo Vocal" });
    expect(mute.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(mute);
    expect(mute.getAttribute("aria-pressed")).toBe("true");
    expect(getByRole("slider", { name: "Kick" }).getAttribute("aria-valuetext")).toBe("-4.0 dB, muted");

    fireEvent.click(solo);
    expect(solo.getAttribute("aria-pressed")).toBe("true");
    expect(getByRole("group", { name: "Bass" }).hasAttribute("data-silenced")).toBe(true);
    expect(getByRole("group", { name: "Vocal" }).hasAttribute("data-silenced")).toBe(false);
    expect(getByRole("slider", { name: "Bass" }).getAttribute("aria-valuetext")).toBe("-3.0 dB, silenced by solo");
    expect(getByRole("slider", { name: "Kick" }).getAttribute("aria-valuetext")).toBe("-4.0 dB, muted, silenced by solo");

    fireEvent.click(solo);
    expect(getByRole("group", { name: "Bass" }).hasAttribute("data-silenced")).toBe(false);
  });

  test("each strip gives an agent its own entry, and an agent sets level, mute and solo", async () => {
    const agent = createAgent();
    const { getByRole } = render(desk);
    const entries = agent.snapshot().filter((item) => item.component === "channel-fader");
    console.log("channel-fader snapshot entry:", JSON.stringify(entries[0]));
    expect(entries.length).toBe(3);
    expect(entries[0]).toMatchObject({
      component: "channel-fader",
      label: "Kick",
      level: -4,
      muted: false,
      soloed: false,
      silenced: false,
      min: -60,
      max: 6,
      actions: ["setLevel", "setMuted", "setSoloed"],
    });

    const steps = await act(() =>
      agent.act({
        steps: [
          { ref: "Bass", action: "setLevel", args: [-12.5] },
          { ref: "Kick", action: "setMuted", args: [true] },
          { ref: "Vocal", action: "setSoloed", args: [true] },
        ],
      }),
    );
    expect(steps.ok).toBe(true);
    expect(getByRole("slider", { name: "Bass" }).getAttribute("aria-valuenow")).toBe("-12.5");
    expect(getByRole("button", { name: "Mute Kick" }).getAttribute("aria-pressed")).toBe("true");
    expect(getByRole("button", { name: "Solo Vocal" }).getAttribute("aria-pressed")).toBe("true");
    expect(getByRole("group", { name: "Bass" }).hasAttribute("data-silenced")).toBe(true);
    expect(agent.snapshot().find((item) => item.label === "Bass")).toMatchObject({ silenced: true, level: -12.5 });
  });

  test("an agent is refused outside the range, off the grid, with a wrong flag, when disabled, and when the app cancels", async () => {
    const agent = createAgent();
    function Held() {
      const [muted, setMuted] = useState(false);
      return (
        <ChannelFader
          name="Held"
          muted={muted}
          onMutedChange={(next, details) => {
            if (details.source === "agent") details.cancel();
            else setMuted(next);
          }}
        />
      );
    }
    const { getByRole } = render(
      <div>
        <ChannelFader name="Bus" />
        <ChannelFader name="Locked" disabled />
        <Held />
      </div>,
    );

    for (const [action, args] of [
      ["setLevel", [12]],
      ["setLevel", [-3.2]],
      ["setLevel", ["loud"]],
      ["setMuted", ["yes"]],
    ] as const) {
      const result = await act(() => agent.act({ steps: [{ ref: "Bus", action, args: [...args] }] }));
      expect([action, args[0], result.ok]).toEqual([action, args[0], false]);
    }
    expect(getByRole("slider", { name: "Bus" }).getAttribute("aria-valuenow")).toBe("0");

    const locked = await act(() => agent.act({ steps: [{ ref: "Locked", action: "setMuted", args: [true] }] }));
    expect(locked.ok).toBe(false);
    expect(locked.error?.message).toContain("takes no setMuted");
    const lockedMute = getByRole("button", { name: "Mute Locked" });
    fireEvent.click(lockedMute);
    expect(lockedMute.getAttribute("aria-pressed")).toBe("false");
    fireEvent.keyDown(getByRole("slider", { name: "Locked" }), { key: "ArrowUp" });
    expect(getByRole("slider", { name: "Locked" }).getAttribute("aria-valuenow")).toBe("0");

    const canceled = await act(() => agent.act({ steps: [{ ref: "Held", action: "setMuted", args: [true] }] }));
    expect(canceled.ok).toBe(false);
    expect(canceled.error?.message).toContain("kept mute off");
    expect(getByRole("button", { name: "Mute Held" }).getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(getByRole("button", { name: "Mute Held" }));
    expect(getByRole("button", { name: "Mute Held" }).getAttribute("aria-pressed")).toBe("true");
  });

  test("a linear scale and min equal to max", () => {
    const { getByRole } = render(
      <div>
        <ChannelFader name="Send" scale="linear" defaultLevel={40} unit="%" />
        <ChannelFader name="Fixed" min={-10} max={-10} />
      </div>,
    );
    const send = getByRole("slider", { name: "Send" });
    expect(send.getAttribute("aria-valuetext")).toBe("40 %");
    fireEvent.keyDown(send, { key: "PageUp" });
    expect(send.getAttribute("aria-valuenow")).toBe("50");
    const fixed = getByRole("slider", { name: "Fixed" });
    expect(fixed.getAttribute("aria-valuenow")).toBe("-10");
    // A fader with one value has no "off" at the bottom.
    expect(fixed.getAttribute("aria-valuetext")).toBe("-10.0 dB");
    fireEvent.keyDown(fixed, { key: "ArrowUp" });
    expect(fixed.getAttribute("aria-valuenow")).toBe("-10");
  });
});
