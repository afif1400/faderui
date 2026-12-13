"use client";

import { useEffect, useRef, useState } from "react";
import { AudioMeter } from "@/components/micro/audio-meter";
import { Button } from "@/components/ui/button";

// A made-up signal for the demo: a slow swell with a little jitter, and a few
// layered tones under a moving envelope for the scope. The meter itself only
// reads the level and samples it is given; it never opens a mic.
function useDemoSignal(running: boolean) {
  const [level, setLevel] = useState(0);
  const [samples, setSamples] = useState<number[]>([]);
  const spikeRef = useRef(0);

  useEffect(() => {
    if (!running) {
      setLevel(0);
      setSamples([]);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const swell = 0.45 + 0.25 * Math.sin(t * 1.3) + 0.08 * Math.sin(t * 7.1);
      const spike = spikeRef.current > now ? 1.08 : 0;
      const next = Math.max(spike, Math.min(0.98, swell + (Math.random() - 0.5) * 0.08));
      setLevel(next);
      setSamples(
        Array.from({ length: 128 }, (_, i) => {
          const x = i / 127;
          const tone = 0.6 * Math.sin(x * 21 + t * 9) + 0.26 * Math.sin(x * 47 - t * 13) + 0.14 * Math.sin(x * 71 + t * 23);
          const envelope = 0.5 + 0.5 * Math.sin(x * 5 - t * 2.3);
          // A little gain, so the line reads well in a 24 px tall scope.
          return tone * envelope * Math.min(1, next * 1.6);
        }),
      );
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  return { level, samples, spike: () => (spikeRef.current = performance.now() + 120) };
}

export function AudioMeterPreview() {
  const [running, setRunning] = useState(false);
  const { level, samples, spike } = useDemoSignal(running);

  return (
    <div className="flex w-full max-w-80 flex-col gap-4">
      <AudioMeter label="Master" level={level} />
      <AudioMeter label="Scope" variant="scope" level={level} samples={samples} />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant={running ? "outline" : "primary"} onClick={() => setRunning((value) => !value)}>
          {running ? "Stop signal" : "Start signal"}
        </Button>
        <Button size="sm" variant="outline" disabled={!running} onClick={spike}>
          Send a peak
        </Button>
      </div>
    </div>
  );
}
