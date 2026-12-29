"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { Loader2, Mic, MicOff, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useMessages } from "@/lib/i18n";
import { CHIP } from "@/lib/material";
import { useMotionPresets } from "@/lib/motion";
import { useSound } from "@/lib/sound";
import { dismissSound } from "@/lib/sounds/dismiss";
import { errorSound } from "@/lib/sounds/error";
import { toggleOffSound } from "@/lib/sounds/toggle-off";
import { toggleOnSound } from "@/lib/sounds/toggle-on";
import { cn } from "@/lib/utils";

/** Default English labels for VoiceInput. */
export const voiceInputMessages = {
  label: "Voice input",
  dictate: "Dictate",
  hold: "Hold to talk",
  requesting: "Allow the mic…",
  listening: "Listening",
  stop: "Stop and transcribe",
  release: "Release to transcribe",
  cancel: "Cancel",
  cancelled: "Dictation cancelled",
  transcribing: "Transcribing…",
  transcribed: "Transcribed",
  nothingHeard: "Didn't catch that",
  failed: "Couldn't transcribe",
  failedHint: "Try again.",
  denied: "Mic blocked",
  deniedHint: "Allow the microphone in the browser's site settings, then try again.",
  unavailable: "No microphone",
  unavailableHint: "Connect a microphone, then try again.",
  unsupported: "No recording",
  unsupportedHint: "This browser can't record audio.",
};

/**
 * Where the microphone is: ready, waiting for the person to allow it, listening,
 * waiting for the app's transcript, blocked by the person, or missing.
 */
export type VoiceInputStatus = "idle" | "requesting" | "listening" | "transcribing" | "denied" | "unavailable";

/** Press once to start and again to stop, or hold while talking. */
export type VoiceInputMode = "toggle" | "hold";

/** What the app gets with the recording. */
export type VoiceInputTranscribeInfo = {
  /** Aborts when the person cancels or the component leaves the page; stop the request then. */
  signal: AbortSignal;
  /** How long the person spoke, in milliseconds. */
  duration: number;
};

type Notice = "transcribed" | "nothingHeard" | "failed" | "cancelled";
type Unavailable = "missing" | "unsupported";

type VoiceOptions = {
  status?: VoiceInputStatus;
  mode?: VoiceInputMode;
  disabled?: boolean;
  onStopRequest?: () => boolean;
  onCancelRequest?: () => boolean;
};

const STATUSES: readonly VoiceInputStatus[] = ["idle", "requesting", "listening", "transcribing", "denied", "unavailable"];

const read = (options: VoiceOptions) => ({
  status: STATUSES.includes(options.status as VoiceInputStatus) ? (options.status as VoiceInputStatus) : "idle",
  mode: options.mode === "hold" ? ("hold" as const) : ("toggle" as const),
  disabled: Boolean(options.disabled),
});

/** How long an agent's step waits for the status to move after it asks. */
const SETTLE_MS = 500;

/**
 * The agent sees the status and mode and may stop or cancel. It is never given
 * a way to start: only a person turns the microphone on.
 */
const voiceInputPrimitive = definePrimitive({
  name: "voice-input",
  options: {
    status: "string",
    mode: "string",
    disabled: "boolean",
    onStopRequest: "callback",
    onCancelRequest: "callback",
  },
  controlled: ["status", "mode", "disabled"],
  state: (options: VoiceOptions) => ({ ...read(options), pending: false }),
  sync: read,
  api: (context) => {
    let waiting: { timer: ReturnType<typeof setTimeout>; stop: () => void } | undefined;
    context.onDestroy(() => waiting?.stop());

    // The status moves after the next render, so a step waits to see it change.
    const settle = (leaving: readonly VoiceInputStatus[], what: string) => {
      const moved = () => !leaving.includes(context.store.get().status);
      if (moved()) return Promise.resolve();
      context.store.set({ pending: true });
      return new Promise<void>((resolve, reject) => {
        const started = Date.now();
        const finish = (error?: Error) => {
          if (waiting) clearTimeout(waiting.timer);
          waiting = undefined;
          context.store.set({ pending: false });
          if (error) reject(error);
          else resolve();
        };
        const check = () => {
          if (moved()) return finish();
          if (Date.now() - started >= SETTLE_MS) {
            return finish(new Error(`Voice input did not ${what}: it is still ${context.store.get().status}.`));
          }
          waiting = { timer: setTimeout(check, 16), stop: () => finish(new Error("Voice input left the page.")) };
        };
        waiting = { timer: setTimeout(check, 0), stop: () => finish(new Error("Voice input left the page.")) };
      });
    };

    return {
      /** Stops listening and sends what was heard to the app for its transcript. */
      stop: () => {
        const { status, disabled } = context.store.get();
        if (disabled) throw new Error("Voice input is disabled.");
        if (status !== "listening") {
          throw new Error(`Voice input is ${status}, not listening, so there is nothing to stop.`);
        }
        if (!context.options().onStopRequest?.()) throw new Error("Voice input could not stop.");
        return settle(["listening"], "stop");
      },
      /** Turns the microphone off and drops the recording, or drops a transcript still on its way. */
      cancel: () => {
        const { status, disabled } = context.store.get();
        if (disabled) throw new Error("Voice input is disabled.");
        if (status !== "requesting" && status !== "listening" && status !== "transcribing") {
          throw new Error(`Voice input is ${status}, so there is nothing to cancel.`);
        }
        if (!context.options().onCancelRequest?.()) throw new Error("Voice input could not cancel.");
        return settle(["requesting", "listening", "transcribing"], "cancel");
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state) => ({ status: state.status, mode: state.mode }),
      attrs: (state) => ({ "data-status": state.status, "data-mode": state.mode }),
    }),
    mic: slot({
      attrs: (state) => ({
        type: "button",
        disabled: state.disabled ? "" : undefined,
        "data-status": state.status,
      }),
    }),
    cancel: slot({
      attrs: (state) => ({ type: "button", disabled: state.disabled ? "" : undefined }),
    }),
  }),
  agent: { actions: ["stop", "cancel"] },
});

const parts = createParts(voiceInputPrimitive, { root: "div", mic: "button", cancel: "button" });

export type VoiceInputProps = Omit<ComponentProps<"div">, "children" | "onError"> & {
  /**
   * Turns the recording into text. Called once the person stops, with the audio and how long
   * they spoke; return the text, or throw to show that it failed. Bundles no speech service.
   */
  onTranscribe: (audio: Blob, info: VoiceInputTranscribeInfo) => Promise<string> | string;
  /** Called with the text `onTranscribe` returned, unless it was empty or the person cancelled. */
  onTranscript?: (text: string) => void;
  /** Called with the live microphone stream when listening starts, for apps that transcribe as it streams. The stream ends when listening ends. */
  onStream?: (stream: MediaStream) => void;
  /** Called whenever the status changes. */
  onStatusChange?: (status: VoiceInputStatus) => void;
  /** `toggle`: press to start and again to stop. `hold`: listen while the button is held. Default: "toggle" */
  mode?: VoiceInputMode;
  /** Stops by itself after this many seconds. 0 or less means no limit. Default: 60 */
  maxDuration?: number;
  /** Microphone constraints passed to `getUserMedia`. Default: true */
  audio?: MediaTrackConstraints | true;
  /** Recording format, when the browser supports it. Default: the browser's own choice */
  mimeType?: string;
  /** Turns the button off for people and agents, and ends any recording. Default: false */
  disabled?: boolean;
  /** Plays a quiet sound when listening starts, stops or is cancelled. Default: false */
  sound?: boolean;
  /** Localized label overrides. */
  labels?: Partial<typeof voiceInputMessages>;
};

type Display = "ready" | Notice | Exclude<VoiceInputStatus, "idle" | "unavailable"> | Unavailable;

const BARS = 20;
const BAR_KEYS = Array.from({ length: BARS }, (_, index) => `bar-${index}`);
/** How long a result stays on the button before it reads ready again. */
const NOTICE_MS = { transcribed: 2000, nothingHeard: 2400, failed: 4000, cancelled: 0 } as const;
const STEP_MS = 60;
const QUIET = 0.11;
/** Tallest bar in pixels; heights, not scaling, keep the bar ends round. */
const BAR_PX = 20;
const barHeight = (level: number) => `${Math.max(3, Math.round(level * BAR_PX))}px`;

type Session = {
  stream?: MediaStream;
  recorder?: MediaRecorder;
  chunks: Blob[];
  audio?: AudioContext;
  analyser?: AnalyserNode;
  frame?: number;
  limit?: ReturnType<typeof setTimeout>;
  startedAt: number;
  transcribe?: AbortController;
};

const elapsedText = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

const recordingSupported = () =>
  typeof navigator !== "undefined" &&
  typeof navigator.mediaDevices?.getUserMedia === "function" &&
  typeof MediaRecorder !== "undefined";

/**
 * Microphone button for dictating into a chat: asks for the mic, shows a live
 * level trace and a timer while listening, hands the recording to the app and
 * reports its transcript. Press to toggle or hold to talk, with cancel, and
 * the mic is released on stop, cancel and unmount. Agents can read it and
 * stop or cancel, never start it.
 */
export function VoiceInput({
  onTranscribe,
  onTranscript,
  onStream,
  onStatusChange,
  mode = "toggle",
  maxDuration = 60,
  audio = true,
  mimeType,
  disabled = false,
  sound = false,
  labels,
  className,
  "aria-label": ariaLabel,
  onKeyDown,
  ...props
}: VoiceInputProps) {
  const t = useMessages("voice-input", voiceInputMessages, labels);
  const { reduced, swap } = useMotionPresets();
  const hintId = useId();
  const label = ariaLabel ?? t("label");

  const [status, setStatusState] = useState<VoiceInputStatus>("idle");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [unavailable, setUnavailable] = useState<Unavailable>("missing");

  const playOn = useSound(toggleOnSound, { enabled: sound });
  const playOff = useSound(toggleOffSound, { enabled: sound });
  const playCancel = useSound(dismissSound, { enabled: sound });
  const playError = useSound(errorSound, { enabled: sound });

  const statusRef = useRef<VoiceInputStatus>("idle");
  const session = useRef<Session>({ chunks: [], startedAt: 0 });
  // Bumped on cancel and unmount, so late answers from the browser or the app are dropped.
  const generation = useRef(0);
  const mounted = useRef(true);
  // Hold mode: the person let go while the browser was still asking for the mic.
  const letGo = useRef(false);
  // Hold mode: the button is held down with the pointer or a key.
  const holding = useRef(false);
  // Hold mode: the pointer pressed, so the click that follows is not a toggle.
  const pressed = useRef(false);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const clock = useRef<HTMLSpanElement | null>(null);
  const latest = useRef({ onTranscribe, onTranscript, onStream, onStatusChange, maxDuration, audio, mimeType });
  latest.current = { onTranscribe, onTranscript, onStream, onStatusChange, maxDuration, audio, mimeType };

  const setStatus = useCallback((next: VoiceInputStatus) => {
    if (statusRef.current === next) return;
    statusRef.current = next;
    setStatusState(next);
    latest.current.onStatusChange?.(next);
  }, []);

  /** Ends the frame loop and the time limit, turns off every track and closes the analyser. */
  const release = useCallback(() => {
    const current = session.current;
    if (current.frame !== undefined) cancelAnimationFrame(current.frame);
    if (current.limit !== undefined) clearTimeout(current.limit);
    for (const track of current.stream?.getTracks() ?? []) track.stop();
    current.audio?.close().catch(() => {});
    session.current = { chunks: [], startedAt: 0, transcribe: current.transcribe };
    for (const bar of bars.current) if (bar) bar.style.height = barHeight(QUIET);
    if (clock.current) clock.current.textContent = elapsedText(0);
  }, []);

  const loop = useCallback(() => {
    const current = session.current;
    const samples = current.analyser ? new Float32Array(current.analyser.fftSize) : undefined;
    const history = new Array<number>(BARS).fill(QUIET);
    let level = 0;
    let stepped = performance.now();
    const tick = (now: number) => {
      if (current.analyser && samples) {
        current.analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) sum += sample * sample;
        // Speech sits low on a linear scale; the square root lifts it into view.
        const loud = Math.min(1, Math.sqrt(Math.sqrt(sum / samples.length)) * 1.6);
        level = Math.max(loud, level * 0.82);
      }
      if (now - stepped >= STEP_MS) {
        stepped = now;
        history.shift();
        // Eased towards full height, so a loud voice still has peaks and dips.
        history.push(Math.max(QUIET, Math.tanh(level ** 2 * 2.2)));
        history.forEach((value, index) => {
          const bar = bars.current[index];
          if (bar) bar.style.height = barHeight(value);
        });
      }
      if (clock.current) clock.current.textContent = elapsedText(now - current.startedAt);
      current.frame = requestAnimationFrame(tick);
    };
    current.frame = requestAnimationFrame(tick);
  }, []);

  const cancel = useCallback(
    (quiet = false) => {
      const was = statusRef.current;
      if (was !== "requesting" && was !== "listening" && was !== "transcribing") return false;
      generation.current += 1;
      const { recorder, transcribe } = session.current;
      if (recorder) {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        if (recorder.state !== "inactive") recorder.stop();
      }
      transcribe?.abort();
      release();
      session.current.transcribe = undefined;
      letGo.current = false;
      if (!mounted.current) return true;
      setStatus("idle");
      setNotice("cancelled");
      if (!quiet) playCancel();
      return true;
    },
    [release, setStatus, playCancel],
  );

  const stop = useCallback(() => {
    if (statusRef.current !== "listening") return false;
    const { recorder, chunks, startedAt } = session.current;
    if (!recorder) return false;
    const run = generation.current;
    const duration = Math.max(0, performance.now() - startedAt);
    const recorded = new Promise<Blob>((resolve) => {
      const finish = () => resolve(new Blob(chunks, { type: recorder.mimeType || "audio/webm" }));
      if (recorder.state === "inactive") return finish();
      recorder.onstop = finish;
      recorder.stop();
    });
    release();
    setStatus("transcribing");
    playOff();
    const controller = new AbortController();
    session.current.transcribe = controller;
    void (async () => {
      let text: string;
      try {
        const blob = await recorded;
        if (run !== generation.current) return;
        text = await latest.current.onTranscribe(blob, { signal: controller.signal, duration });
      } catch {
        if (run !== generation.current || controller.signal.aborted || !mounted.current) return;
        session.current.transcribe = undefined;
        setStatus("idle");
        setNotice("failed");
        playError();
        return;
      }
      if (run !== generation.current || controller.signal.aborted || !mounted.current) return;
      session.current.transcribe = undefined;
      const heard = typeof text === "string" && text.trim().length > 0;
      setStatus("idle");
      setNotice(heard ? "transcribed" : "nothingHeard");
      if (heard) latest.current.onTranscript?.(text);
    })();
    return true;
  }, [release, setStatus, playOff, playError]);

  const start = useCallback(async () => {
    const now = statusRef.current;
    if (disabled || now === "requesting" || now === "listening" || now === "transcribing") return;
    if (!recordingSupported()) {
      setUnavailable("unsupported");
      setStatus("unavailable");
      return;
    }
    const run = ++generation.current;
    letGo.current = false;
    setNotice(null);
    setStatus("requesting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: latest.current.audio });
    } catch (error) {
      if (run !== generation.current || !mounted.current) return;
      const name = error instanceof Error ? error.name : "";
      if (name === "NotAllowedError" || name === "SecurityError") {
        setStatus("denied");
      } else {
        setUnavailable("missing");
        setStatus("unavailable");
      }
      playError();
      return;
    }
    // Cancelled, unmounted or let go while the browser was asking: hand the mic straight back.
    if (run !== generation.current || !mounted.current || letGo.current) {
      for (const track of stream.getTracks()) track.stop();
      if (run === generation.current && mounted.current) {
        letGo.current = false;
        setStatus("idle");
      }
      return;
    }
    let recorder: MediaRecorder;
    try {
      const type = latest.current.mimeType;
      recorder = new MediaRecorder(
        stream,
        type && MediaRecorder.isTypeSupported?.(type) ? { mimeType: type } : undefined,
      );
    } catch {
      for (const track of stream.getTracks()) track.stop();
      setUnavailable("unsupported");
      setStatus("unavailable");
      playError();
      return;
    }
    const current: Session = { stream, recorder, chunks: [], startedAt: performance.now() };
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) current.chunks.push(event.data);
    };
    try {
      const Context = window.AudioContext;
      if (Context) {
        const context = new Context();
        const analyser = context.createAnalyser();
        analyser.fftSize = 512;
        context.createMediaStreamSource(stream).connect(analyser);
        current.audio = context;
        current.analyser = analyser;
      }
    } catch {
      // No level trace without Web Audio; recording still works.
    }
    session.current = current;
    recorder.start();
    const limit = latest.current.maxDuration;
    if (Number.isFinite(limit) && limit > 0) {
      current.limit = setTimeout(() => stopRef.current(), limit * 1000);
    }
    latest.current.onStream?.(stream);
    setStatus("listening");
    playOn();
    loop();
  }, [disabled, setStatus, playOn, playError, loop]);

  const stopRef = useRef(stop);
  stopRef.current = stop;

  // Leaving the page hands the mic back and drops any transcript still on its way.
  useEffect(() => {
    mounted.current = true;
    if (!recordingSupported()) {
      setUnavailable("unsupported");
      setStatus("unavailable");
    }
    return () => {
      mounted.current = false;
      generation.current += 1;
      const { recorder, transcribe } = session.current;
      if (recorder) {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        if (recorder.state !== "inactive") recorder.stop();
      }
      transcribe?.abort();
      release();
    };
  }, [release, setStatus]);

  // A result shows for a moment, then the button reads ready again.
  useEffect(() => {
    if (!notice || status !== "idle" || NOTICE_MS[notice] === 0) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS[notice]);
    return () => clearTimeout(timer);
  }, [notice, status]);

  // Turning the component off ends whatever it was doing.
  useEffect(() => {
    if (disabled) cancel(true);
  }, [disabled, cancel]);

  const unsupported = status === "unavailable" && unavailable === "unsupported";
  const busy = status === "requesting" || status === "transcribing";
  const active = status === "requesting" || status === "listening" || status === "transcribing";

  const finishHold = () => {
    if (!holding.current) return;
    holding.current = false;
    if (statusRef.current === "listening") stop();
    else if (statusRef.current === "requesting") letGo.current = true;
  };

  const onMicPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (mode !== "hold" || event.button !== 0 || disabled || unsupported) return;
    holding.current = true;
    pressed.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    void start();
  };

  const onMicKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (mode !== "hold" || (event.key !== " " && event.key !== "Enter")) return;
    event.preventDefault();
    if (event.repeat || holding.current || disabled || unsupported) return;
    holding.current = true;
    void start();
  };

  const onMicKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (mode !== "hold" || (event.key !== " " && event.key !== "Enter")) return;
    event.preventDefault();
    finishHold();
  };

  const onMicClick = () => {
    if (disabled || unsupported || busy) return;
    // In hold mode the press is handled on the way down and up. A click with no press before it
    // comes from assistive technology, which cannot hold, so it toggles instead.
    if (mode === "hold" && (pressed.current || holding.current)) {
      pressed.current = false;
      return;
    }
    if (statusRef.current === "listening") stop();
    else void start();
  };

  const onRootKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== "Escape" || !active) return;
    event.preventDefault();
    cancel();
  };

  const display: Display =
    status === "idle" ? (notice && notice !== "cancelled" ? notice : "ready") : status === "unavailable" ? unavailable : status;

  const micLabel =
    status === "listening"
      ? t(mode === "hold" ? "release" : "stop")
      : status === "requesting"
        ? t("requesting")
        : status === "transcribing"
          ? t("transcribing")
          : status === "denied"
            ? t("denied")
            : status === "unavailable"
              ? t(unavailable === "unsupported" ? "unsupported" : "unavailable")
              : t(mode === "hold" ? "hold" : "dictate");

  const hint =
    status === "denied"
      ? t("deniedHint")
      : status === "unavailable"
        ? t(unavailable === "unsupported" ? "unsupportedHint" : "unavailableHint")
        : display === "failed"
          ? t("failedHint")
          : "";

  const announcement =
    status === "listening"
      ? t("listening")
      : status === "transcribing"
        ? t("transcribing")
        : status === "requesting"
          ? t("requesting")
          : status === "denied" || status === "unavailable"
            ? `${micLabel}. ${hint}`
            : notice === "failed"
              ? `${t("failed")}. ${t("failedHint")}`
              : notice
                ? t(notice)
                : "";

  const layers: { key: Display; text?: string }[] = [
    { key: "ready", text: t(mode === "hold" ? "hold" : "dictate") },
    { key: "requesting", text: t("requesting") },
    { key: "listening" },
    { key: "transcribing", text: t("transcribing") },
    { key: "transcribed", text: t("transcribed") },
    { key: "nothingHeard", text: t("nothingHeard") },
    { key: "failed", text: t("failed") },
    { key: "denied", text: t("denied") },
    { key: "missing", text: t("unavailable") },
    { key: "unsupported", text: t("unsupported") },
  ];

  const icon = status === "listening" ? "stop" : busy ? "busy" : status === "denied" || status === "unavailable" ? "off" : "mic";

  return (
    <parts.Root
      {...props}
      status={status}
      mode={mode}
      disabled={disabled}
      onStopRequest={stop}
      onCancelRequest={cancel}
      aria-label={label}
      onKeyDown={onRootKeyDown}
      className={cn(
        "relative inline-flex h-9 max-w-full rounded-full text-sm text-foreground",
        CHIP,
        status === "denied" && "border-destructive/35",
        disabled && "opacity-50",
        className,
      )}
    >
      <parts.Mic
        aria-label={micLabel}
        aria-describedby={hint ? hintId : undefined}
        aria-disabled={busy || unsupported ? "true" : undefined}
        onClick={onMicClick}
        onPointerDown={onMicPointerDown}
        onPointerUp={finishHold}
        onPointerCancel={finishHold}
        onLostPointerCapture={finishHold}
        onKeyDown={onMicKeyDown}
        onKeyUp={onMicKeyUp}
        // Leaving the button or the window means the key-up never arrives, so it counts as letting go.
        onBlur={finishHold}
        onContextMenu={(event) => {
          if (mode === "hold") event.preventDefault();
        }}
        className={cn(
          "flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-full ps-1 pe-3.5 text-start select-none",
          "transition-[background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
          "hover:bg-surface-2 active:scale-[0.98] motion-reduce:active:scale-100",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "disabled:cursor-not-allowed disabled:hover:bg-transparent",
          "aria-disabled:cursor-default aria-disabled:hover:bg-transparent aria-disabled:active:scale-100",
          mode === "hold" && "touch-none",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "relative grid size-7 shrink-0 place-items-center rounded-full transition-colors duration-200",
            status === "listening"
              ? "bg-destructive bg-[linear-gradient(180deg,rgb(255_255_255/0.2),transparent_70%)] text-white dark:bg-[#dc2626] shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]"
              : "bg-surface-2 text-foreground",
            status === "denied" && "text-destructive",
            status === "unavailable" && "text-muted-foreground",
          )}
        >
          {status === "requesting" && !reduced ? (
            <span className="absolute inset-0 animate-ping rounded-full bg-foreground/15" />
          ) : null}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={icon}
              className="grid place-items-center"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(2px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(2px)" }}
              transition={swap}
            >
              {icon === "stop" ? (
                <span className="size-2.5 rounded-[3px] bg-current" />
              ) : icon === "busy" ? (
                <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" />
              ) : icon === "off" ? (
                <MicOff className="size-3.5" />
              ) : (
                <Mic className="size-3.5" />
              )}
            </motion.span>
          </AnimatePresence>
        </span>
        {/* Every face sits in one cell, so the pill keeps one width whatever it says. */}
        <span aria-hidden="true" className="grid min-w-0 flex-1">
          {layers.map((layer) => {
            const showing = layer.key === display;
            return (
              <span
                key={layer.key}
                className={cn(
                  "col-start-1 row-start-1 flex min-w-0 items-center transition-[opacity,translate] duration-200 ease-[var(--ease-fader-out)]",
                  showing ? "opacity-100" : "invisible translate-y-0.5 opacity-0 motion-reduce:translate-y-0",
                )}
              >
                {layer.key === "listening" ? (
                  <span className="flex items-center gap-2.5 pe-7">
                    <span className="flex h-5 items-center gap-[2px]">
                      {/* Fixed slots; the trace scrolls through them, newest on the right. */}
                      {BAR_KEYS.map((key, index) => (
                        <span
                          key={key}
                          ref={(element) => {
                            bars.current[index] = element;
                          }}
                          className="w-[2px] rounded-full bg-current transition-[height] duration-75 ease-linear"
                          style={{ height: barHeight(QUIET), opacity: 0.3 + (0.7 * (index + 1)) / BARS }}
                        />
                      ))}
                    </span>
                    <span ref={clock} className="font-mono text-xs text-muted-foreground tabular-nums">
                      {elapsedText(0)}
                    </span>
                  </span>
                ) : (
                  <span
                    className={cn(
                      "truncate text-sm font-medium",
                      (layer.key === "requesting" || layer.key === "transcribing") && "pe-7",
                      (layer.key === "failed" || layer.key === "denied") && "text-destructive",
                      (layer.key === "missing" || layer.key === "unsupported" || layer.key === "nothingHeard") &&
                        "text-muted-foreground",
                    )}
                  >
                    {layer.text}
                  </span>
                )}
              </span>
            );
          })}
        </span>
      </parts.Mic>
      <AnimatePresence initial={false}>
        {active ? (
          <motion.span
            key="cancel"
            className="absolute inset-y-0 end-1 grid place-items-center"
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
            transition={swap}
          >
            <parts.Cancel
              aria-label={t("cancel")}
              onClick={() => cancel()}
              className={cn(
                "grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground",
                "transition-[background-color,color,scale] duration-150 ease-[var(--ease-fader-out)]",
                "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              )}
            >
              <X aria-hidden="true" className="size-3.5" />
            </parts.Cancel>
          </motion.span>
        ) : null}
      </AnimatePresence>
      <span id={hintId} className="sr-only">
        {hint}
      </span>
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </parts.Root>
  );
}
