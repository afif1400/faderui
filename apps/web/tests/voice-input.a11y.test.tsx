import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { axe } from "jest-axe";
import { VoiceInput, type VoiceInputTranscribeInfo } from "@/components/ui/voice-input";

const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean; MediaRecorder?: unknown };

type FakeTrack = { stopped: boolean; stop: () => void };

/** A stand-in microphone: counts requests and remembers every track it hands out. */
const media = {
  requests: 0,
  tracks: [] as FakeTrack[],
  answer: "allow" as "allow" | "deny" | "missing" | "later",
  later: [] as ((stream: MediaStream) => void)[],
};

const stream = () => {
  const track: FakeTrack = {
    stopped: false,
    stop() {
      this.stopped = true;
    },
  };
  media.tracks.push(track);
  return { getTracks: () => [track] } as unknown as MediaStream;
};

class FakeRecorder {
  state: "inactive" | "recording" = "inactive";
  mimeType = "audio/webm";
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  static isTypeSupported() {
    return true;
  }
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    queueMicrotask(() => {
      this.ondataavailable?.({ data: new Blob(["voice"], { type: "audio/webm" }) });
      this.onstop?.();
    });
  }
}

const install = (supported = true) => {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: supported
      ? {
          getUserMedia: async () => {
            media.requests += 1;
            if (media.answer === "deny") throw Object.assign(new Error("denied"), { name: "NotAllowedError" });
            if (media.answer === "missing") throw Object.assign(new Error("none"), { name: "NotFoundError" });
            if (media.answer === "later") return new Promise<MediaStream>((resolve) => media.later.push(resolve));
            return stream();
          },
        }
      : undefined,
  });
  env.MediaRecorder = supported ? FakeRecorder : undefined;
};

beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = false;
  media.requests = 0;
  media.tracks = [];
  media.answer = "allow";
  media.later = [];
  install();
});
afterEach(() => {
  cleanup();
  env.IS_REACT_ACT_ENVIRONMENT = true;
});

const allReleased = () => media.tracks.length > 0 && media.tracks.every((track) => track.stopped);

const voiceEntry = (agent: ReturnType<typeof createAgent>) =>
  agent.snapshot().find((item) => item.component === "voice-input" && !item.offPage);

describe("VoiceInput", () => {
  test("passes axe, records on a press, hands the audio over and shows the result", async () => {
    const heard: { audio: Blob; info: VoiceInputTranscribeInfo }[] = [];
    const texts: string[] = [];
    const { container, getByRole, queryByRole } = render(
      <VoiceInput
        onTranscribe={(audio, info) => {
          heard.push({ audio, info });
          return "Move the cache layer";
        }}
        onTranscript={(text) => texts.push(text)}
      />,
    );
    expect((await axe(container)).violations).toEqual([]);
    expect(getByRole("group", { name: "Voice input" })).toBeTruthy();
    expect(queryByRole("button", { name: "Cancel" })).toBe(null);

    fireEvent.click(getByRole("button", { name: "Dictate" }));
    await waitFor(() => expect(getByRole("status").textContent).toBe("Listening"));
    expect(media.requests).toBe(1);
    expect(getByRole("button", { name: "Cancel" })).toBeTruthy();
    expect((await axe(container)).violations).toEqual([]);

    fireEvent.click(getByRole("button", { name: "Stop and transcribe" }));
    // The mic is off as soon as listening stops, before the app answers.
    expect(allReleased()).toBe(true);
    await waitFor(() => expect(getByRole("status").textContent).toBe("Transcribed"));
    expect(heard).toHaveLength(1);
    expect(heard[0].audio.size).toBeGreaterThan(0);
    expect(heard[0].info.signal.aborted).toBe(false);
    expect(texts).toEqual(["Move the cache layer"]);
    expect(getByRole("button", { name: "Dictate" })).toBeTruthy();
  });

  test("an agent reads the state and can stop, but can never start the microphone", async () => {
    const agent = createAgent();
    let transcribed = 0;
    const { getByRole } = render(
      <VoiceInput
        onTranscribe={() => {
          transcribed += 1;
          return "ok";
        }}
      />,
    );
    const entry = voiceEntry(agent);
    expect(entry).toEqual({
      ref: entry?.ref as string,
      component: "voice-input",
      label: "Voice input",
      status: "idle",
      mode: "toggle",
      disabled: false,
      actions: ["stop", "cancel"],
    });

    // No action starts listening, and pressing the mic through the agent is refused.
    for (const action of ["start", "press", "click", "setValue"]) {
      const refused = await agent.act({ steps: [{ ref: "Voice input", action, args: ["Dictate"] }] });
      expect(refused.ok).toBe(false);
    }
    const nothing = await agent.act({ steps: [{ ref: "Voice input", action: "stop" }] });
    expect(nothing.ok).toBe(false);
    expect(nothing.error?.message).toContain("nothing to stop");
    expect(media.requests).toBe(0);
    expect(voiceEntry(agent)).toMatchObject({ status: "idle" });

    // A person starts it; the agent may stop it.
    fireEvent.click(getByRole("button", { name: "Dictate" }));
    await waitFor(() => expect(voiceEntry(agent)).toMatchObject({ status: "listening" }));
    const stopped = await agent.act({ steps: [{ ref: "Voice input", action: "stop" }] });
    expect(stopped.ok).toBe(true);
    expect(allReleased()).toBe(true);
    await waitFor(() => expect(getByRole("status").textContent).toBe("Transcribed"));
    expect(transcribed).toBe(1);
    expect(voiceEntry(agent)).toMatchObject({ status: "idle" });
  });

  test("Escape and the agent cancel, drop the recording and release the mic", async () => {
    const agent = createAgent();
    const signals: AbortSignal[] = [];
    const texts: string[] = [];
    const { getByRole } = render(
      <VoiceInput
        onTranscribe={(_, { signal }) => {
          signals.push(signal);
          return new Promise<string>(() => {});
        }}
        onTranscript={(text) => texts.push(text)}
      />,
    );
    const mic = getByRole("button", { name: "Dictate" });
    fireEvent.click(mic);
    await waitFor(() => expect(getByRole("status").textContent).toBe("Listening"));
    fireEvent.keyDown(getByRole("group", { name: "Voice input" }), { key: "Escape" });
    await waitFor(() => expect(getByRole("status").textContent).toBe("Dictation cancelled"));
    expect(allReleased()).toBe(true);
    expect(signals).toHaveLength(0);

    // Cancelling while the app transcribes aborts its request and keeps its text out.
    fireEvent.click(getByRole("button", { name: "Dictate" }));
    await waitFor(() => expect(getByRole("status").textContent).toBe("Listening"));
    fireEvent.click(getByRole("button", { name: "Stop and transcribe" }));
    await waitFor(() => expect(voiceEntry(agent)).toMatchObject({ status: "transcribing" }));
    await waitFor(() => expect(signals).toHaveLength(1));
    const cancelled = await agent.act({ steps: [{ ref: "Voice input", action: "cancel" }] });
    expect(cancelled.ok).toBe(true);
    expect(signals[0].aborted).toBe(true);
    expect(texts).toEqual([]);
    expect(voiceEntry(agent)).toMatchObject({ status: "idle" });
    const again = await agent.act({ steps: [{ ref: "Voice input", action: "cancel" }] });
    expect(again.ok).toBe(false);
    expect(again.error?.message).toContain("nothing to cancel");
  });

  test("says when the mic is blocked, missing or unsupported, and when transcribing fails", async () => {
    media.answer = "deny";
    const first = render(<VoiceInput onTranscribe={() => ""} />);
    fireEvent.click(first.getByRole("button", { name: "Dictate" }));
    const blocked = await waitFor(() => first.getByRole("button", { name: "Mic blocked" }));
    expect(blocked.getAttribute("aria-describedby")).toBeTruthy();
    expect(first.getByRole("status").textContent).toContain("site settings");
    expect((await axe(first.container)).violations).toEqual([]);
    first.unmount();

    media.answer = "missing";
    const second = render(<VoiceInput onTranscribe={() => ""} />);
    fireEvent.click(second.getByRole("button", { name: "Dictate" }));
    await waitFor(() => second.getByRole("button", { name: "No microphone" }));
    // A press tries again: a microphone may have been connected since.
    media.answer = "allow";
    fireEvent.click(second.getByRole("button", { name: "No microphone" }));
    await waitFor(() => expect(second.getByRole("status").textContent).toBe("Listening"));
    // An empty transcript is not passed on.
    fireEvent.click(second.getByRole("button", { name: "Stop and transcribe" }));
    await waitFor(() => expect(second.getByRole("status").textContent).toBe("Didn't catch that"));
    second.unmount();

    const third = render(
      <VoiceInput
        onTranscribe={() => {
          throw new Error("service down");
        }}
      />,
    );
    fireEvent.click(third.getByRole("button", { name: "Dictate" }));
    await waitFor(() => expect(third.getByRole("status").textContent).toBe("Listening"));
    fireEvent.click(third.getByRole("button", { name: "Stop and transcribe" }));
    await waitFor(() => expect(third.getByRole("status").textContent).toBe("Couldn't transcribe. Try again."));
    third.unmount();

    install(false);
    const fourth = render(<VoiceInput onTranscribe={() => ""} />);
    const none = await waitFor(() => fourth.getByRole("button", { name: "No recording" }));
    expect(none.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(none);
    expect(media.requests).toBe(4);
  });

  test("hold mode listens while held, from the pointer and the keyboard", async () => {
    const agent = createAgent();
    let transcribed = 0;
    const { getByRole } = render(
      <VoiceInput
        mode="hold"
        onTranscribe={() => {
          transcribed += 1;
          return "held";
        }}
      />,
    );
    expect(voiceEntry(agent)).toMatchObject({ mode: "hold" });
    const mic = getByRole("button", { name: "Hold to talk" });
    fireEvent.pointerDown(mic, { button: 0, pointerId: 1 });
    await waitFor(() => expect(mic.getAttribute("aria-label")).toBe("Release to transcribe"));
    fireEvent.pointerUp(mic, { button: 0, pointerId: 1 });
    fireEvent.click(mic);
    await waitFor(() => expect(getByRole("status").textContent).toBe("Transcribed"));
    expect(transcribed).toBe(1);

    fireEvent.keyDown(mic, { key: " " });
    await waitFor(() => expect(mic.getAttribute("aria-label")).toBe("Release to transcribe"));
    fireEvent.keyUp(mic, { key: " " });
    await waitFor(() => expect(transcribed).toBe(2));

    // Focus leaves while the key is down, as when the window changes: no key-up comes, so the mic must stop.
    fireEvent.keyDown(mic, { key: " " });
    await waitFor(() => expect(mic.getAttribute("aria-label")).toBe("Release to transcribe"));
    fireEvent.blur(mic);
    await waitFor(() => expect(transcribed).toBe(3));
    expect(media.tracks).toHaveLength(3);
    expect(allReleased()).toBe(true);
  });

  test("releases the mic on unmount and when it was let go during the permission prompt", async () => {
    const listening = render(<VoiceInput onTranscribe={() => "x"} />);
    fireEvent.click(listening.getByRole("button", { name: "Dictate" }));
    await waitFor(() => expect(listening.getByRole("status").textContent).toBe("Listening"));
    listening.unmount();
    expect(allReleased()).toBe(true);

    // Unmounted while the browser still asks: the stream that arrives later is handed straight back.
    media.answer = "later";
    const asking = render(<VoiceInput onTranscribe={() => "x"} />);
    fireEvent.click(asking.getByRole("button", { name: "Dictate" }));
    await waitFor(() => expect(media.later).toHaveLength(1));
    asking.unmount();
    media.later[0](stream());
    await waitFor(() => expect(media.tracks.at(-1)?.stopped).toBe(true));

    // Hold mode: released before the prompt was answered, so it never starts listening.
    const held = render(<VoiceInput mode="hold" onTranscribe={() => "x"} />);
    const mic = held.getByRole("button", { name: "Hold to talk" });
    fireEvent.pointerDown(mic, { button: 0, pointerId: 1 });
    await waitFor(() => expect(media.later).toHaveLength(2));
    fireEvent.pointerUp(mic, { button: 0, pointerId: 1 });
    media.later[1](stream());
    await waitFor(() => expect(held.getByRole("button", { name: "Hold to talk" })).toBeTruthy());
    expect(media.tracks.at(-1)?.stopped).toBe(true);
    expect(held.getByRole("status").textContent).toBe("");
  });

  test("a time limit stops by itself, and disabled blocks people and agents", async () => {
    const agent = createAgent();
    let transcribed = 0;
    const onTranscribe = () => {
      transcribed += 1;
      return "limited";
    };
    const { getByRole, rerender } = render(<VoiceInput maxDuration={0.05} onTranscribe={onTranscribe} />);
    fireEvent.click(getByRole("button", { name: "Dictate" }));
    await waitFor(() => expect(transcribed).toBe(1));
    expect(allReleased()).toBe(true);

    // Turning it off mid-recording ends the recording.
    rerender(<VoiceInput maxDuration={0} onTranscribe={onTranscribe} />);
    fireEvent.click(getByRole("button", { name: "Dictate" }));
    await waitFor(() => expect(getByRole("status").textContent).toBe("Listening"));
    rerender(<VoiceInput maxDuration={0} onTranscribe={onTranscribe} disabled />);
    await waitFor(() => expect(allReleased()).toBe(true));
    expect(transcribed).toBe(1);

    expect(voiceEntry(agent)).toMatchObject({ disabled: true, status: "idle" });
    const refused = await agent.act({ steps: [{ ref: "Voice input", action: "stop" }] });
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain("takes no stop now");
    const mic = getByRole("button", { name: "Dictate" }) as HTMLButtonElement;
    expect(mic.disabled).toBe(true);
    fireEvent.click(mic);
    expect(media.requests).toBe(2);
  });
});
